// Helpers for tests that start the real server in a child process against a temporary folder for
// uploads and a temporary Postgres database (needs `npm run db:local` running).
// Test-only credentials; they exist only inside that database and are deleted afterwards.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const BACKEND = path.join(__dirname, '..', 'backend');
const TEST_ADMIN_PASSWORD = 'test-only-main-admin-pass-1';
const TEST_ADMIN_SECRET = 'test-only-secret-0123456789abcdef0123456789abcdef';
// Tests create and drop databases, so this can only ever be a server on this computer.
const PG = 'postgres://postgres:local@127.0.0.1:5433';

const databaseName = (dataDir) => `test_${path.basename(dataDir).toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
const databaseUrl = (dataDir) => `${PG}/${databaseName(dataDir)}`;

/** Runs async code with a connected `client` in a child process and waits for it. */
function pgSync(url, code) {
  const script = `const { Client, types } = require('pg'); types.setTypeParser(20, Number);
    (async () => { const client = new Client({ connectionString: ${JSON.stringify(url)} }); await client.connect();
    try { ${code} } finally { await client.end(); } })().catch((e) => { console.error(e.message); process.exit(1); });`;
  const r = spawnSync(process.execPath, ['-e', script], { cwd: BACKEND, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(r.stderr || 'database helper failed');
  return r.stdout;
}

function makeDataDir(label) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `lounge-${label}-`));
  pgSync(`${PG}/postgres`, `await client.query('CREATE DATABASE ${databaseName(dir)}');`);
  return dir;
}

function testEnv(dataDir, extra = {}) {
  const env = { ...process.env, DATA_DIR: dataDir, SITE_DATABASE_URL: databaseUrl(dataDir), ADMIN_PASSWORD: TEST_ADMIN_PASSWORD, ADMIN_SECRET: TEST_ADMIN_SECRET, ...extra };
  for (const key of ['VERCEL', 'VERCEL_ENV', 'NODE_ENV', 'BLOB_READ_WRITE_TOKEN', 'PRIVATE_BLOB_READ_WRITE_TOKEN', 'CRON_SECRET']) {
    if (!(key in extra)) delete env[key];
  }
  return env;
}

/** Starts backend/server.js on a free-ish port and waits until it answers. */
async function startServer(dataDir, port, extraEnv = {}) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: BACKEND,
    env: testEnv(dataDir, { PORT: String(port), HOST: '127.0.0.1', ...extraEnv }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let output = '';
  child.stdout.on('data', (d) => { output += d; });
  child.stderr.on('data', (d) => { output += d; });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error(`server exited early:\n${output}`);
    try {
      const res = await fetch(`${base}/api/settings`);
      if (res.ok) return { child, base, output: () => output };
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  child.kill();
  throw new Error(`server did not start:\n${output}`);
}

function stopServer(server) {
  return new Promise((resolve) => {
    if (server.child.exitCode !== null || server.child.signalCode) return resolve();
    server.child.once('exit', () => resolve());
    server.child.kill();
  });
}

/** Runs a snippet in a fresh Node process with the backend as cwd; returns stdout. */
function runNode(dataDir, code, extraEnv = {}) {
  const r = spawnSync(process.execPath, ['-e', code], { cwd: BACKEND, env: testEnv(dataDir, extraEnv), encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** Every row of every table except schema_migrations and login_attempts, in a fixed order. */
function dumpDatabase(dataDir) {
  return JSON.parse(pgSync(databaseUrl(dataDir), `
    const tables = (await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT IN ('schema_migrations', 'login_attempts') ORDER BY 1")).rows;
    const out = {};
    for (const t of tables) out[t.tablename] = (await client.query('SELECT * FROM ' + t.tablename + ' ORDER BY 1')).rows;
    process.stdout.write(JSON.stringify(out));`));
}

function makeClient(base) {
  return async function api(urlPath, { method = 'GET', session, body, headers: extra } = {}) {
    const headers = { 'Content-Type': 'application/json', Origin: base, ...extra };
    if (session) headers.Cookie = session;
    const res = await fetch(`${base}${urlPath}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    const cookie = res.headers.get('set-cookie');
    return { status: res.status, data, session: cookie ? cookie.split(';')[0] : session };
  };
}

/** The new site starts almost empty: adds made-up test rows for tests that need a full menu. */
async function addTestContent(server, session) {
  const sharp = require(path.join(BACKEND, 'node_modules', 'sharp'));
  const api = makeClient(server.base);
  const post = async (url, body) => {
    const r = await api(url, { method: 'POST', session, body });
    if (r.status !== 200) throw new Error(`test content: ${url} ${r.status} ${r.data.error}`);
    return r.data.id;
  };
  const foodId = await post('/api/admin/categories', { name: 'TEST Meny ditore', name_en: 'TEST Daily menu', type: 'food' });
  const drinkId = await post('/api/admin/categories', { name: 'TEST Birra', type: 'drinks' });
  await post('/api/admin/categories', { name: 'TEST Birra Draft', type: 'drinks' });
  for (let i = 1; i <= 8; i += 1) await post('/api/admin/items', { category_id: foodId, name: `TEST ushqim ${i}`, price: i, available: 1 });
  for (let i = 1; i <= 3; i += 1) await post('/api/admin/items', { category_id: drinkId, name: `TEST pije ${i}`, price: 2.5, available: 1 });
  const jpg = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: '#357' } }).jpeg().toBuffer();
  const fd = new FormData();
  fd.set('image', new Blob([jpg], { type: 'image/jpeg' }), 'p.jpg');
  fd.set('format', 'landscape');
  fd.set('crop', JSON.stringify({ x: 0, y: 0, w: 1, h: 1 }));
  fd.set('category', 'interior');
  const res = await fetch(`${server.base}/api/admin/gallery`, { method: 'POST', headers: { Origin: server.base, Cookie: session }, body: fd });
  if (!res.ok) throw new Error('test content: gallery photo');
  return { foodId, drinkId };
}

function removeDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  pgSync(`${PG}/postgres`, `await client.query('DROP DATABASE IF EXISTS ${databaseName(dir)} WITH (FORCE)');`);
}

module.exports = {
  BACKEND, TEST_ADMIN_PASSWORD, makeDataDir, testEnv, databaseUrl, pgSync, startServer, stopServer, runNode, dumpDatabase, makeClient, addTestContent, removeDir
};
