#!/usr/bin/env node
/**
 * Video upload limit: up to and including 150 MB (150 * 1024 * 1024 bytes) is accepted, one byte
 * more is rejected (413),
 * rejected files leave nothing behind, and magic-byte + auth checks still apply.
 * Usage: node scripts/test-video-limit.js
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { makeDataDir, startServer, stopServer, makeClient, removeDir, TEST_ADMIN_PASSWORD } = require('./lib-test-server');

const MB = 1024 * 1024;
let passed = 0;
function ok(cond, label) { assert.ok(cond, label); passed += 1; console.log(`  PASS  ${label}`); }

function fakeMp4(bytes) {
  const buf = Buffer.alloc(bytes);
  buf.writeUInt32BE(24, 0);
  buf.write('ftypisom', 4, 'latin1');
  return buf;
}

async function upload(base, session, buf, name = 'clip.mp4', type = 'video/mp4') {
  const fd = new FormData();
  fd.set('video', new Blob([buf], { type }), name);
  fd.set('title', 'test');
  const res = await fetch(`${base}/api/admin/videos`, { method: 'POST', headers: { Origin: base, ...(session ? { Cookie: session } : {}) }, body: fd });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

function videoFiles(dataDir) {
  const dir = path.join(dataDir, 'video-sources');
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isFile()) : [];
}

async function main() {
  const backendLimit = require('../backend/limits').MAX_VIDEO_BYTES;
  const frontendSrc = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'src', 'limits.js'), 'utf8');
  ok(backendLimit === 150 * MB, 'backend MAX_VIDEO_BYTES = 150 * 1024 * 1024');
  ok(/MAX_VIDEO_BYTES = 150 \* 1024 \* 1024/.test(frontendSrc), 'frontend MAX_VIDEO_BYTES is the same value');

  const dataDir = makeDataDir('video');
  const server = await startServer(dataDir, 5000 + Math.floor(Math.random() * 90));
  try {
    const api = makeClient(server.base);
    const { session } = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });

    ok((await upload(server.base, null, fakeMp4(MB))).status === 401, 'not logged in: rejected (401)');

    let accepted = 0;
    for (const size of [1 * MB, 50 * MB, 100 * MB, 150 * MB]) {
      const r = await upload(server.base, session, fakeMp4(size));
      ok(r.status === 200 && r.data.id && r.data.status === 'processing', `${size / MB} MB video: accepted (queued for processing)`);
      accepted += 1;
    }
    const kept = videoFiles(dataDir);
    ok(kept.length === accepted && kept.every((f) => f.endsWith('.mp4')), 'accepted sources stored privately with their verified extension');

    const over = await upload(server.base, session, fakeMp4(150 * MB + 1));
    ok(over.status === 413, '150 MB + 1 byte: rejected (413)');
    ok(over.data.error === 'Videoja është më e madhe se 150 MB. Ju lutem zgjidhni një video më të vogël.', 'Albanian message');
    ok(over.data.error_en === 'The video is larger than 150 MB. Please choose a smaller video.', 'English message');
    ok((await upload(server.base, session, fakeMp4(151 * MB))).status === 413, '151 MB: rejected (413)');
    ok(videoFiles(dataDir).length === accepted, 'rejected uploads left no temporary files');
    const listed = (await api('/api/admin/videos', { session })).data;
    ok(listed.filter((v) => v.status !== 'ready').length === accepted, 'rejected uploads created no video records');

    const fake = await upload(server.base, session, Buffer.from('<html>not a video</html>'.padEnd(2048, ' ')));
    ok(fake.status === 400, 'fake video (wrong magic bytes): rejected');
    ok((await upload(server.base, session, fakeMp4(MB), 'x.txt', 'text/plain')).status === 400, 'non-video MIME type: rejected');
    ok(videoFiles(dataDir).length === accepted, 'rejected fakes left no files');

    const activeCode = ['backend/upload.js', 'backend/routes/admin.js', 'frontend/src/admin/GalleryAdmin.jsx']
      .map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
    ok(!/200\s*\*\s*1024\s*\*\s*1024/.test(activeCode), 'no 200 MB limit left in active upload code');

    console.log(`\nVIDEO LIMIT TEST PASSED (${passed} checks)`);
  } finally {
    await stopServer(server);
    removeDir(dataDir);
  }
}

main().catch((err) => { console.error(`\nVIDEO LIMIT TEST FAILED: ${err.message}`); process.exit(1); });
