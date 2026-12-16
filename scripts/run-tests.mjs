// Runs every test, one after the other. Needs the local Postgres (npm run db:local).
//   npm test
import { spawnSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const lib = createRequire(import.meta.url)('./lib-test-server.js');
const results = [];
const note = (name, code, out) => {
  results.push({ test: name, result: code === 0 ? 'PASS' : 'FAIL' });
  console.log(`${code === 0 ? 'PASS' : 'FAIL'}  ${name}`);
  if (code !== 0) console.log(out.split('\n').slice(-25).join('\n'));
};

for (const t of ['check-merge-markers.js', 'test-migrations.js', 'test-restaurant-data-persistence.js', 'test-admin-recovery.js',
  'test-admin-sections.js', 'test-gallery-category.js', 'test-hero-photos.js', 'test-home-content.js', 'test-video-limit.js', 'test-video-processor.js',
  'test-video-queue.js', 'test-backup.js', 'test-hero-shuffle.mjs', 'test-home-rotators.mjs', 'test-video-sound.mjs']) {
  const r = spawnSync(process.execPath, [path.join(dir, t)], { encoding: 'utf8' });
  note(t, r.status, `${r.stdout}${r.stderr}`);
}

// These need a running server: each gets its own, with its own new database.
for (const t of ['admin-test.js', 'verify-admin-ui.mjs', 'test-editor-session.js', 'media-audit.js']) {
  const data = lib.makeDataDir('served');
  const server = await lib.startServer(data, 4007);
  const env = { ...lib.testEnv(data), API_BASE: server.base, ADMIN_TEST_PASSWORD: lib.TEST_ADMIN_PASSWORD };
  const [code, out] = await new Promise((resolve) => {
    const c = spawn(process.execPath, [path.join(dir, t), server.base], { env });
    let o = '';
    c.stdout.on('data', (d) => { o += d; });
    c.stderr.on('data', (d) => { o += d; });
    c.on('close', (status) => resolve([status, o]));
  });
  note(t, code, out);
  await lib.stopServer(server);
  lib.removeDir(data);
}
const failed = results.filter((r) => r.result === 'FAIL');
console.log(`\n${results.length - failed.length} of ${results.length} test files passed`);
process.exit(failed.length ? 1 : 0);
