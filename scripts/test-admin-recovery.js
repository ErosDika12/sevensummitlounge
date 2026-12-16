#!/usr/bin/env node
/**
 * Tests backend/scripts/recover-main-admin.js and show-main-admin.js against a temporary DATA_DIR.
 * The generated password is captured here only to prove it works; it is never printed.
 *
 * Usage: node scripts/test-admin-recovery.js
 */
const assert = require('assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const {
  BACKEND, TEST_ADMIN_PASSWORD, makeDataDir, testEnv, startServer, stopServer, makeClient, dumpDatabase, removeDir
} = require('./lib-test-server');

let passed = 0;
function ok(cond, label) {
  assert.ok(cond, label);
  passed += 1;
  console.log(`  PASS  ${label}`);
}

function script(dataDir, name, args = [], extraEnv = {}) {
  return spawnSync(process.execPath, [path.join('scripts', name), ...args], {
    cwd: BACKEND, env: testEnv(dataDir, extraEnv), encoding: 'utf8', input: ''
  });
}

async function main() {
  const dataDir = makeDataDir('recover');
  const port = 4900 + Math.floor(Math.random() * 90);
  let server;
  try {
    server = await startServer(dataDir, port);
    const api = makeClient(server.base);
    const login = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    ok(login.status === 200, 'main admin logs in with the old password');
    const oldSession = login.session;
    await api('/api/admin/admins', { method: 'POST', session: oldSession, body: { email: 'ed@test.local', name: 'Ed', password: 'test-only-editor-pass-1' } });
    await stopServer(server);

    // show-main: safe fields only
    const shown = script(dataDir, 'show-main-admin.js');
    ok(shown.status === 0 && shown.stdout.includes('admin@sevensummits.local') && shown.stdout.includes('main_admin'), 'admin:show-main lists id, email, name, role, status');
    ok(!/scrypt|password|hash|token/i.test(shown.stdout), 'admin:show-main prints no password hash or token data');

    // refuses without confirmation
    const refused = script(dataDir, 'recover-main-admin.js');
    ok(refused.status !== 0 && /Refusing/.test(refused.stderr), 'admin:recover refuses without confirmation');
    ok(script(dataDir, 'recover-main-admin.js', ['--email', 'ed@test.local'], { CONFIRM_MAIN_ADMIN_RESET: 'YES' }).status !== 0, 'admin:recover refuses an email already used by another admin');

    // recover with a new email
    const rec = script(dataDir, 'recover-main-admin.js', ['--email', 'owner@test.local'], { CONFIRM_MAIN_ADMIN_RESET: 'YES' });
    ok(rec.status === 0, 'admin:recover succeeds with explicit confirmation');
    const match = rec.stdout.match(/New password \(shown once\): (\S+)/);
    const newPassword = match && match[1];
    ok(newPassword && newPassword.length >= 24, 'new password is at least 24 characters');
    ok(!rec.stderr.includes(newPassword), 'password appears only once, on stdout');
    ok((rec.stdout.match(new RegExp(newPassword.replace(/[-_]/g, '\\$&'), 'g')) || []).length === 1, 'password printed exactly once');

    const content = dumpDatabase(dataDir);
    ok(!JSON.stringify(content).includes(newPassword), 'password is not stored in plain text in the database');

    const st = { m: content.admins.filter((a) => a.role === 'main_admin').length, a: content.admins };
    ok(st.m === 1, 'still exactly one main_admin (no duplicate created)');
    ok(st.a[0].email === 'owner@test.local' && st.a[0].role === 'main_admin' && st.a[0].status === 'active', 'email changed, role main_admin kept, status active');
    ok(st.a[0].token_version > 1 && st.a[0].updated_at > st.a[0].created_at, 'token_version bumped and updated_at set');
    ok(st.a[1].email === 'ed@test.local' && st.a[1].role === 'website_editor', 'other admins untouched');

    // effects through the real server (restart, so ADMIN_PASSWORD bootstrap also runs)
    server = await startServer(dataDir, port);
    const api2 = makeClient(server.base);
    ok((await api2('/api/admin/me', { session: oldSession })).status === 401, 'old session is signed out (401)');
    ok((await api2('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } })).status === 401, 'old email + old password no longer work');
    ok((await api2('/api/admin/login', { method: 'POST', body: { email: 'owner@test.local', password: TEST_ADMIN_PASSWORD } })).status === 401, 'ADMIN_PASSWORD did not overwrite the recovered password on restart');
    const fresh = await api2('/api/admin/login', { method: 'POST', body: { email: 'owner@test.local', password: newPassword } });
    ok(fresh.status === 200 && fresh.data.admin?.role === 'main_admin', 'new email + new password log in as main_admin');
    await stopServer(server);
    server = null;

    // no HTTP route for recovery
    const routes = fs.readFileSync(path.join(BACKEND, 'routes', 'admin.js'), 'utf8') + fs.readFileSync(path.join(BACKEND, 'routes', 'public.js'), 'utf8');
    ok(!/forgot|recover|reset-password|master/i.test(routes), 'no forgot/recover/reset/master route exists in the API');

    console.log(`\nRECOVERY TEST PASSED (${passed} checks)`);
  } finally {
    if (server) await stopServer(server);
    removeDir(dataDir);
  }
}

main().catch((err) => {
  console.error(`\nRECOVERY TEST FAILED: ${err.message}`);
  process.exit(1);
});
