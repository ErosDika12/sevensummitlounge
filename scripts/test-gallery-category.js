#!/usr/bin/env node
/**
 * Gallery/video category validation: an unknown category is refused with 400 (it used to throw
 * inside the async handler and crash the whole server), and the server keeps answering afterwards.
 * Usage: node scripts/test-gallery-category.js
 */
const assert = require('assert');
const sharp = require('../backend/node_modules/sharp');
const { makeDataDir, startServer, stopServer, makeClient, removeDir, TEST_ADMIN_PASSWORD } = require('./lib-test-server');

let passed = 0;
function ok(cond, label) { assert.ok(cond, label); passed += 1; console.log(`  PASS  ${label}`); }

async function main() {
  const dataDir = makeDataDir('gallery-category');
  const server = await startServer(dataDir, 5100 + Math.floor(Math.random() * 90));
  try {
    const api = makeClient(server.base);
    const { session } = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    const jpg = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: '#a33' } }).jpeg().toBuffer();
    const post = async (category) => {
      const fd = new FormData();
      fd.set('image', new Blob([jpg], { type: 'image/jpeg' }), 'p.jpg');
      fd.set('format', 'landscape');
      fd.set('crop', JSON.stringify({ x: 0, y: 0, w: 1, h: 1 }));
      fd.set('category', category);
      const res = await fetch(`${server.base}/api/admin/gallery`, { method: 'POST', headers: { Origin: server.base, Cookie: session }, body: fd });
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
    const bad = await post('cocktails');
    ok(bad.status === 400 && bad.data.error_en === 'The category is not valid.', "unknown category 'cocktails': 400");
    ok((await fetch(`${server.base}/api/settings`)).status === 200, 'server still answers after the bad request');
    const drinks = await post('drinks');
    ok(drinks.status === 200 && drinks.data.id, "new category 'drinks' (Pije): accepted");
    const good = await post('interior');
    ok(good.status === 200 && good.data.id, "valid category 'interior': accepted");
    const put = await fetch(`${server.base}/api/admin/gallery/${good.data.id}`, { method: 'PUT', headers: { Origin: server.base, Cookie: session, 'Content-Type': 'application/json' }, body: JSON.stringify({ category: 'nope', alt: 'x' }) });
    ok(put.status === 400, 'PUT with unknown category: 400');
  } finally {
    await stopServer(server);
    removeDir(dataDir);
  }
  console.log(`\n${passed} checks passed`);
}
main().catch((e) => { console.error(e); process.exit(1); });
