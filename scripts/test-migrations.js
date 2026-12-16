#!/usr/bin/env node
/**
 * Run-once migration checks:
 *   - new database: all migrations apply once; later runs apply 0 and change nothing
 *   - a failing migration rolls back and is NOT recorded; it retries next time
 *   - two instances starting at the same moment fill the database only once
 *   - production refuses to start without a database address or a strong admin password
 * Usage: node scripts/test-migrations.js
 */
const assert = require('assert');
const { spawn } = require('child_process');
const { BACKEND, makeDataDir, runNode, dumpDatabase, databaseUrl, pgSync, testEnv, removeDir } = require('./lib-test-server');

let passed = 0;
function ok(cond, label) {
  assert.ok(cond, label);
  passed += 1;
  console.log(`  PASS  ${label}`);
}

const RUN = (list = 'MIGRATIONS') => `const db = require('./database');
  const { runMigrations, MIGRATIONS } = require('./migrations');
  runMigrations(db, { migrations: ${list}, log() {} })
    .then((r) => process.stdout.write(JSON.stringify(r)), (e) => { console.error(e.message); process.exitCode = 1; })
    .finally(() => db.close());`;

function run(dataDir, list) {
  const r = runNode(dataDir, RUN(list));
  return r.status === 0 ? JSON.parse(r.stdout) : { error: r.stderr };
}
const has = (dir, sql) => Number(pgSync(databaseUrl(dir), `process.stdout.write(String((await client.query(${JSON.stringify(sql)})).rowCount));`)) > 0;

async function main() {
  const dirs = [];
  try {
    const fresh = makeDataDir('mig');
    dirs.push(fresh);
    ok(run(fresh).applied.length === 2, '1st run on a new database applies both migrations');
    const after1 = JSON.stringify(dumpDatabase(fresh));
    ok(run(fresh).applied.length === 0, '2nd run applies 0');
    ok(run(fresh).applied.length === 0, '3rd run applies 0');
    ok(JSON.stringify(dumpDatabase(fresh)) === after1, 'content identical after the 2nd and 3rd runs');
    const d = JSON.parse(after1);
    ok(d.categories.length > 0 && d.items.length > 0 && d.settings.length > 0, 'seed filled the new database once');
    ok(d.items.every((i) => i.name.includes('[PLACEHOLDER]') && i.price === null), 'seed menu: only marked placeholders, no prices');
    ok(d.gallery.length === 0 && d.videos.length === 0, 'seed has no photos or videos');

    const failing = `[...MIGRATIONS, { id: '999_test_failure', up: async (db) => {
      await db.prepare("INSERT INTO settings (key, value) VALUES ('test_half_done', 'x')").run();
      throw new Error('boom'); } }]`;
    ok(/999_test_failure failed/.test(run(fresh, failing).error || ''), 'a failing migration stops with a clear error');
    ok(!has(fresh, "SELECT 1 FROM schema_migrations WHERE id = '999_test_failure'"), 'failed migration is NOT recorded as applied');
    ok(!has(fresh, "SELECT 1 FROM settings WHERE key = 'test_half_done'"), 'failed migration changes are rolled back');
    const retry = run(fresh, "[...MIGRATIONS, { id: '999_test_failure', up: async () => {} }]");
    ok(retry.applied?.length === 1 && retry.applied[0] === '999_test_failure', 'once fixed, it runs on the next start');

    const twin = makeDataDir('twin');
    dirs.push(twin);
    const start = () => new Promise((resolve) => {
      const c = spawn(process.execPath, ['-e', "const db = require('./db'); db.ready().then(() => db.close(), (e) => { console.error(e.message); process.exit(1); })"], { cwd: BACKEND, env: testEnv(twin), stdio: 'ignore' });
      c.on('close', resolve);
    });
    const codes = await Promise.all([start(), start(), start()]);
    const t = dumpDatabase(twin);
    ok(codes.every((c) => c === 0), 'three instances starting together all start');
    ok(t.categories.length === d.categories.length && t.admins.length === 1, 'the database was filled only once, with one main admin');

    const noUrl = runNode(fresh, "require('./env').databaseUrl()", { SITE_DATABASE_URL: '' });
    ok(noUrl.status !== 0 && /FATAL: SITE_DATABASE_URL is required/.test(noUrl.stderr), 'no database address: refuses to start');
    const blank = makeDataDir('weak');
    dirs.push(blank);
    const readyCode = "const db = require('./db'); db.ready().then(() => db.close(), (e) => { console.error(e.message); process.exit(1); })";
    const weak = runNode(blank, readyCode, { NODE_ENV: 'production', ADMIN_PASSWORD: '' });
    ok(weak.status !== 0 && /FATAL: ADMIN_PASSWORD/.test(weak.stderr), 'production without ADMIN_PASSWORD refuses to start');

    console.log(`\nMIGRATION TEST PASSED (${passed} checks)`);
  } finally {
    dirs.forEach(removeDir);
  }
}

main().catch((err) => {
  console.error(`\nMIGRATION TEST FAILED: ${err.message}`);
  process.exit(1);
});
