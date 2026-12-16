#!/usr/bin/env node
/**
 * Proves: Editor change → server restart → migrations run again → change is still there.
 *
 * Uses the same HTTP API the Admin UI uses, real server processes, and one temporary
 * DATA_DIR that plays the role of the server. It edits exactly the kinds of
 * values that older builds used to overwrite on every start (homepage text, English
 * hours, an item's English name, an item photo, a category note), then simulates
 * restarts and a redeploy and compares the whole database before and after.
 *
 * Usage: node scripts/test-restaurant-data-persistence.js
 */
const assert = require('assert');
const {
  makeDataDir, startServer, stopServer, runNode, dumpDatabase, makeClient, removeDir, TEST_ADMIN_PASSWORD
} = require('./lib-test-server');

const PORT = 4700 + Math.floor(Math.random() * 200);
const EDITS = {
  home_intro_sq: 'TEST persistence: teksti i ri i ballinës nga Editori',
  hours_en: 'TEST persistence: every day 09:00 - 05:00',
  tagline_sq: 'TEST persistence: slogani i Editorit'
};

let passed = 0;
function ok(cond, label) {
  assert.ok(cond, label);
  passed += 1;
  console.log(`  PASS  ${label}`);
}

async function readState(base, session) {
  const api = makeClient(base);
  const settings = (await api('/api/admin/settings', { session })).data;
  const items = (await api('/api/admin/items', { session })).data;
  const categories = (await api('/api/admin/categories', { session })).data;
  return { settings, items, categories };
}

async function main() {
  const dataDir = makeDataDir('persist');
  let server;
  try {
    // --- Boot 1: brand-new database (seed runs once) ---------------------------------
    server = await startServer(dataDir, PORT);
    let api = makeClient(server.base);
    ok(/applied 2:/.test(server.output()), 'first boot applies both migrations (incl. initial seed)');

    const main = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    ok(main.status === 200, 'main admin logs in');
    const editorEmail = 'editor@test.local';
    const editorPassword = 'test-only-editor-pass-1';
    const created = await api('/api/admin/admins', { method: 'POST', session: main.session, body: { email: editorEmail, name: 'Test Editor', password: editorPassword } });
    ok(created.status === 200, 'main admin creates a website_editor');
    const editor = await api('/api/admin/login', { method: 'POST', body: { email: editorEmail, password: editorPassword } });
    ok(editor.status === 200 && editor.data.admin?.role === 'website_editor', 'website_editor logs in');

    // Editor changes restaurant content through the Admin API.
    // Each Admin page saves only its own fields: homepage texts under Ballina, hours under Kontakti.
    const { hours_en, ...ballinaEdits } = EDITS;
    ok((await api('/api/admin/settings?section=ballina', { method: 'PUT', session: editor.session, body: ballinaEdits })).status === 200, 'editor saves homepage text (Ballina)');
    ok((await api('/api/admin/settings?section=kontakti', { method: 'PUT', session: editor.session, body: { hours_en } })).status === 200, 'editor saves hours (Kontakti)');
    const before = await readState(server.base, editor.session);
    const item = before.items[0];
    const changedItem = { ...item, name_en: 'TEST persistence item name', image: '' };
    ok((await api(`/api/admin/items/${item.id}`, { method: 'PUT', session: editor.session, body: changedItem })).status === 200, 'editor edits a menu item (English name, photo removed)');
    const category = before.categories.find((c) => c.type === 'food');
    ok((await api(`/api/admin/categories/${category.id}`, { method: 'PUT', session: editor.session, body: { ...category, note: 'TEST persistence note 05:00' } })).status === 200, 'editor edits a category note (with 05:00, which an old fix-up rewrote)');

    const edited = await readState(server.base, editor.session);
    for (const [k, v] of Object.entries(EDITS)) ok(edited.settings[k] === v, `value saved: ${k}`);
    await stopServer(server);
    const snapshot = dumpDatabase(dataDir);

    // --- Boot 2: new process, same DATA_DIR (restart) ---------------------------------
    server = await startServer(dataDir, PORT);
    ok(/applied 0/.test(server.output()), 'restart applies 0 migrations');
    let after = await readState(server.base, editor.session);
    for (const [k, v] of Object.entries(EDITS)) ok(after.settings[k] === v, `after restart: ${k} unchanged`);
    const itemAfter = after.items.find((i) => i.id === item.id);
    ok(itemAfter.name_en === 'TEST persistence item name', 'after restart: item English name unchanged');
    ok(!itemAfter.image, 'after restart: removed item photo was NOT refilled');
    ok(after.categories.find((c) => c.id === category.id).note === 'TEST persistence note 05:00', 'after restart: category note unchanged');
    ok(editor.session && (await makeClient(server.base)('/api/admin/me', { session: editor.session })).status === 200, 'after restart: editor session still valid');
    await stopServer(server);
    ok(JSON.stringify(dumpDatabase(dataDir)) === JSON.stringify(snapshot), 'after restart: whole database identical (all tables, all rows)');

    // --- Migrations run again by hand (second migration run) -------------------------
    const rerun = runNode(dataDir, "const r=require('./migrations');const db=require('./database');r.runMigrations(db,{log(){}}).then((x)=>{process.stdout.write(JSON.stringify(x));return db.close()})");
    ok(rerun.status === 0 && JSON.parse(rerun.stdout).applied.length === 0, 'second migration run applies 0');
    ok(JSON.stringify(dumpDatabase(dataDir)) === JSON.stringify(snapshot), 'after second migration run: database identical');

    // --- Boot 3: redeploy-like start (fresh process, migrations, bootstrap) -----------
    server = await startServer(dataDir, PORT);
    api = makeClient(server.base);
    after = await readState(server.base, editor.session);
    for (const [k, v] of Object.entries(EDITS)) ok(after.settings[k] === v, `after redeploy-like start: ${k} unchanged`);
    const pub = (await api('/api/settings?lang=sq')).data;
    ok(JSON.stringify(pub).includes(EDITS.home_intro_sq), 'public API serves the Editor text, not the seed text');
    await stopServer(server);
    ok(JSON.stringify(dumpDatabase(dataDir)) === JSON.stringify(snapshot), 'after redeploy-like start: database identical (menu, gallery, videos, settings, admins)');

    console.log(`\nPERSISTENCE TEST PASSED (${passed} checks)`);
  } finally {
    if (server) await stopServer(server);
    removeDir(dataDir);
  }
}

main().catch((err) => {
  console.error(`\nPERSISTENCE TEST FAILED: ${err.message}`);
  process.exit(1);
});
