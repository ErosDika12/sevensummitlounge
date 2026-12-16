#!/usr/bin/env node
/**
 * Daily cron and backups: the cron address is closed without its secret; it writes one complete
 * JSON backup; only the newest 30 are kept; a restore into ANOTHER, empty database brings back
 * every row; a broken file changes nothing.
 * Usage: node scripts/test-backup.js
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { BACKEND, makeDataDir, testEnv, startServer, stopServer, makeClient, addTestContent, dumpDatabase, removeDir, TEST_ADMIN_PASSWORD } = require('./lib-test-server');

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log(`  PASS  ${label}`); };
const SECRET = 'test-only-cron-secret-0123456789';
const restore = (dir, file, confirm = 'YES') => spawnSync(process.execPath, ['scripts/restore-backup.js', file], { cwd: BACKEND, env: testEnv(dir, { CONFIRM_RESTORE: confirm }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

async function main() {
  const a = makeDataDir('backup');
  const b = makeDataDir('restore');
  let server = await startServer(a, 5400 + Math.floor(Math.random() * 90), { CRON_SECRET: SECRET });
  try {
    const api = makeClient(server.base);
    const { session } = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    await addTestContent(server, session);
    const cron = (secret) => api('/api/cron/daily', { headers: secret ? { Authorization: `Bearer ${secret}` } : {} });
    ok((await cron()).status === 401, 'cron: closed without the secret');
    ok((await cron('wrong')).status === 401, 'cron: closed with a wrong secret');

    const dir = path.join(a, 'backups');
    fs.mkdirSync(dir, { recursive: true });
    for (let i = 1; i <= 31; i += 1) fs.writeFileSync(path.join(dir, `2020-01-${String(i).padStart(2, '0')}T00-00-00-000Z.json`), '{}');
    const run = await cron(SECRET);
    ok(run.status === 200 && run.data.ok, 'cron: runs with the secret');
    const kept = fs.readdirSync(dir).sort();
    ok(kept.length === 30 && kept.at(-1) === path.basename(run.data.backup.key), 'only the newest 30 backups are kept, the new one included');
    ok((await fetch(`${server.base}/uploads/../backups/${kept.at(-1)}`)).status !== 200, 'a backup has no public address');

    const before = dumpDatabase(a);
    const file = path.join(a, 'copy.json');
    fs.copyFileSync(path.join(dir, kept.at(-1)), file);
    const bad = path.join(a, 'bad.json');
    fs.writeFileSync(bad, JSON.stringify({ version: 1, tables: {} }));

    const first = restore(b, file);
    ok(first.status === 0, `restore into an empty test database ${first.stderr || ''}`);
    const after = dumpDatabase(b);
    const plain = (d) => JSON.stringify({ ...d, admins: d.admins.map(({ token_version, ...r }) => r) });
    ok(plain(after) === plain(before), 'every row of every table is back');
    ok(after.admins[0].token_version > before.admins[0].token_version, 'old sign-ins stop working after a restore');
    ok(restore(b, bad).status !== 0 && plain(dumpDatabase(b)) === plain(after), 'a broken file is refused and changes nothing');
    ok(restore(b, file, '').status !== 0, 'restore without a confirmation changes nothing');
    await stopServer(server);

    server = await startServer(b, 5400 + Math.floor(Math.random() * 90));
    const api2 = makeClient(server.base);
    const login = await api2('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    ok(login.status === 200, 'the restored website starts and the admin can log in');
    const added = await api2('/api/admin/categories', { method: 'POST', session: login.session, body: { name: 'TEST pas rikthimit', type: 'food' } });
    ok(added.status === 200 && !before.categories.some((c) => c.id === added.data.id), 'new rows get new ids after a restore');
  } finally {
    await stopServer(server);
    removeDir(a);
    removeDir(b);
  }
  console.log(`\nBACKUP TEST PASSED (${passed} checks)`);
}
main().catch((e) => { console.error(`\nBACKUP TEST FAILED: ${e.message}`); process.exit(1); });
