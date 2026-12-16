#!/usr/bin/env node
/**
 * What the Ballina and Kontakti screens control on the public website: the chosen homepage videos
 * and their order, the ratings, and which addresses exist.
 * Usage: node scripts/test-home-content.js
 */
const assert = require('assert');
const { makeDataDir, startServer, stopServer, makeClient, databaseUrl, pgSync, removeDir, TEST_ADMIN_PASSWORD } = require('./lib-test-server');

let passed = 0;
const ok = (cond, label) => { assert.ok(cond, label); passed += 1; console.log(`  PASS  ${label}`); };

async function main() {
  const dir = makeDataDir('home');
  const server = await startServer(dir, 5500 + Math.floor(Math.random() * 90));
  try {
    const api = makeClient(server.base);
    const { session } = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    const save = (section, body) => api(`/api/admin/settings?section=${section}`, { method: 'PUT', session, body });
    const settings = async () => (await api('/api/settings')).data;

    ok((await settings()).hero_videos.length === 0 && !(await settings()).hero_video, 'new website: no homepage video');
    const [v1, v2, v3] = [1, 2, 3].map((n) => `/uploads/videos/${String(n).repeat(16)}.mp4`);
    pgSync(databaseUrl(dir), `for (const s of ${JSON.stringify([v1, v2, v3])}) await client.query("INSERT INTO videos (src, title, category, status, created_at) VALUES ($1, 'TEST', 'atmosphere', 'ready', 1)", [s]);`);
    let s = await settings();
    ok(s.hero_videos.length === 3 && s.hero_videos_ordered === false, 'nothing chosen: every ready video plays');
    const r = await save('ballina', { hero_videos: `${v3},${v1}` });
    s = await settings();
    ok(r.status === 200 && s.hero_videos.join() === `${v3},${v1}` && s.hero_videos_ordered === true, 'chosen videos play, in the chosen order');
    await save('ballina', { hero_videos: '' });
    ok((await settings()).hero_videos.length === 3, 'choice cleared: every ready video plays again');

    s = await settings();
    ok(s.ratings.map((x) => `${x.name} ${x.score} ${x.count}`).join() === 'Google 4.9 423,TripAdvisor 5.0 61', 'ratings from the brief');
    ok((await save('kontakti', { rating_google_score: '4.8', rating_google_count: '430', rating_checked_sq: 'TEST 2027' })).status === 200, 'ratings can be edited');
    s = await settings();
    ok(s.ratings[0].score === '4.8' && s.ratings[0].count === '430' && s.ratings_checked === 'TEST 2027', 'edited rating is public');
    await save('kontakti', { rating_google_url: '' });
    ok((await settings()).ratings.length === 1, 'a rating without a link is not shown');
    ok((await save('kontakti', { rating_google_url: 'javascript:alert(1)' })).status === 400, 'a link must be http(s)');

    const guesses = await Promise.all(Array.from({ length: 9 }, () => fetch(`${server.base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: server.base },
      body: JSON.stringify({ email: 'guess@example.com', password: 'wrong-password-1' })
    }).then((r) => r.status)));
    ok(guesses.filter((s) => s === 401).length === 5 && guesses.filter((s) => s === 429).length === 4, '9 password guesses at once: 5 checked, 4 refused');

    for (const p of ['/api/nope', '/uploads/nope.jpg', '/.env', '/backend/db.js']) ok((await fetch(`${server.base}${p}`)).status === 404, `${p} answers 404`);
    for (const p of ['/', '/menu', '/gallery', '/about', '/contact', '/privacy', '/terms', '/admin', '/admin/menu']) ok((await fetch(`${server.base}${p}`)).status === 200, `${p} answers 200`);
    for (const p of ['/nuk-ekziston', '/menu/x']) ok((await fetch(`${server.base}${p}`)).status === 404, `${p} answers 404`);
  } finally {
    await stopServer(server);
    removeDir(dir);
  }
  console.log(`\nHOME CONTENT TEST PASSED (${passed} checks)`);
}
main().catch((e) => { console.error(`\nHOME CONTENT TEST FAILED: ${e.message}`); process.exit(1); });
