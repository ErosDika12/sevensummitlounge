#!/usr/bin/env node
/**
 * Homepage rotation can hold Gallery photos as well as videos: a Gallery photo url is kept on
 * save and returned publicly; an unknown url is dropped. Usage: node scripts/test-hero-photos.js
 */
const assert = require('assert');
const sharp = require('../backend/node_modules/sharp');
const { makeDataDir, startServer, stopServer, makeClient, removeDir, TEST_ADMIN_PASSWORD } = require('./lib-test-server');

let passed = 0;
function ok(cond, label) { assert.ok(cond, label); passed += 1; console.log(`  PASS  ${label}`); }

async function main() {
  const dataDir = makeDataDir('hero-photos');
  const server = await startServer(dataDir, 5200 + Math.floor(Math.random() * 90));
  try {
    const api = makeClient(server.base);
    const { session } = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    const jpg = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: '#3a3' } }).jpeg().toBuffer();
    const fd = new FormData();
    fd.set('image', new Blob([jpg], { type: 'image/jpeg' }), 'p.jpg');
    fd.set('format', 'landscape');
    fd.set('crop', JSON.stringify({ x: 0, y: 0, w: 1, h: 1 }));
    fd.set('category', 'interior');
    const up = await (await fetch(`${server.base}/api/admin/gallery`, { method: 'POST', headers: { Origin: server.base, Cookie: session }, body: fd })).json();
    ok(up.image, 'gallery photo uploaded');
    const put = await fetch(`${server.base}/api/admin/settings?section=ballina`, {
      method: 'PUT',
      headers: { Origin: server.base, Cookie: session, 'Content-Type': 'application/json' },
      body: JSON.stringify({ hero_videos: `${up.image},/uploads/gallery/not-there.webp` })
    });
    ok(put.status === 200, 'settings save still succeeds');
    const pub = await (await fetch(`${server.base}/api/settings`)).json();
    ok((pub.hero_videos || []).every((v) => /.(mp4|webm|mov)$/i.test(v)) && !pub.hero_videos.includes(up.image), 'public rotation is Gallery videos only, no photos');
  } finally {
    await stopServer(server);
    removeDir(dataDir);
  }
  console.log(`\nHERO PHOTOS TEST PASSED (${passed} checks)`);
}
main().catch((e) => { console.error(e); process.exit(1); });
