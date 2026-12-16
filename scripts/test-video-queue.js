#!/usr/bin/env node
/**
 * Video queue end to end against a real server and a temporary DATA_DIR:
 * - three uploads close together → processed one at a time, in order (never 2 active);
 * - a corrupted upload fails without blocking the others; its source is kept;
 * - processing → ready, processing → failed, failed → processing → ready (Admin retry);
 * - public API shows only ready videos; processing/failed are hidden;
 * - ready: optimized MP4 + JPEG poster under random names, source deleted;
 * - restart while encoding: the job resumes after the restart and is processed exactly once;
 * - Ballina upload: homepage keeps the old video until the new one is ready.
 * Usage: node scripts/test-video-queue.js
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ffmpegPath = require('../backend/node_modules/ffmpeg-static');
const { makeDataDir, startServer, stopServer, makeClient, removeDir, dumpDatabase, TEST_ADMIN_PASSWORD } = require('./lib-test-server');

let passed = 0;
function ok(cond, label) { assert.ok(cond, label); passed += 1; console.log(`  PASS  ${label}`); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ENV = { VIDEO_JOB_STALE_MS: '4000', VIDEO_QUEUE_TICK_MS: '500' };

function gen(dataDir, name, secs, size = '1920x1080') {
  const out = path.join(dataDir, '..', `${path.basename(dataDir)}-${name}`);
  const r = spawnSync(ffmpegPath, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=size=${size}:rate=30`, '-f', 'lavfi', '-i', 'sine', '-t', String(secs), '-c:v', 'libx264', '-crf', '14', '-c:a', 'aac', '-shortest', out]);
  if (r.status !== 0) throw new Error('could not generate test video');
  return out;
}
function corrupt() {
  const b = Buffer.alloc(300000, 9);
  b.writeUInt32BE(24, 0);
  b.write('ftypisom', 4, 'latin1');
  return b;
}
async function upload(server, session, buf, route = '/api/admin/videos', title = 't') {
  const fd = new FormData();
  fd.set('video', new Blob([buf], { type: 'video/mp4' }), 'clip.mp4');
  fd.set('title', title);
  fd.set('category', 'atmosphere');
  const res = await fetch(`${server.base}${route}`, { method: 'POST', headers: { Origin: server.base, Cookie: session }, body: fd });
  return { status: res.status, data: await res.json() };
}
const jobs = (dataDir) => dumpDatabase(dataDir).video_jobs;
const files = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isFile()) : []);

async function waitFor(fn, label, ms = 120000, onTick) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (onTick) onTick();
    if (await fn()) return;
    await sleep(250);
  }
  throw new Error(`timeout: ${label}`);
}

async function main() {
  const dataDir = makeDataDir('vqueue');
  const port = 5300 + Math.floor(Math.random() * 90);
  let server = await startServer(dataDir, port, ENV);
  const api = makeClient(server.base);
  const login = async () => (await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } })).session;
  try {
    let session = await login();
    const clipA = fs.readFileSync(gen(dataDir, 'a.mp4', 6));
    const clipC = fs.readFileSync(gen(dataDir, 'c.mp4', 3, '1080x1920'));
    const publicBefore = (await api('/api/videos')).data.length;

    // --- 1. Three uploads close together; the middle one is corrupted.
    const [a, b, c] = await Promise.all([upload(server, session, clipA, undefined, 'A'), upload(server, session, corrupt(), undefined, 'B'), upload(server, session, clipC, undefined, 'C')]);
    ok([a, b, c].every((r) => r.status === 200 && r.data.status === 'processing'), 'three uploads accepted immediately with status processing');
    const ids = [a, b, c].map((r) => r.data.id);
    const pub1 = (await api('/api/videos')).data;
    ok(pub1.length === publicBefore && !pub1.some((v) => ids.includes(v.id)), 'processing videos are hidden from the public API');

    let maxActive = 0;
    await waitFor(() => jobs(dataDir).filter((j) => ids.includes(j.video_id)).every((j) => j.state === 'done' || j.state === 'failed'), 'three jobs finished', 180000, () => {
      maxActive = Math.max(maxActive, jobs(dataDir).filter((j) => j.state === 'active').length);
    });
    ok(maxActive <= 1, `never more than one active encoder (max seen: ${maxActive})`);
    const js = jobs(dataDir).filter((j) => ids.includes(j.video_id)).sort((x, y) => x.id - y.id);
    ok(js[0].started_at <= js[1].started_at && js[1].started_at <= js[2].started_at, 'FIFO order');
    ok(js[1].finished_at <= js[2].started_at && js[0].finished_at <= js[1].started_at, 'each job started only after the previous one finished');
    const rows = Object.fromEntries(dumpDatabase(dataDir).videos.map((v) => [v.id, v]));
    ok(rows[ids[0]].status === 'ready' && rows[ids[2]].status === 'ready', 'A and C: processing → ready');
    ok(rows[ids[1]].status === 'failed' && rows[ids[1]].error, `B (corrupted): processing → failed: "${rows[ids[1]].error}"`);
    ok(!/[\\/]/.test(rows[ids[1]].error), 'failure reason has no file paths');
    ok(/^\/uploads\/videos\/[0-9a-f]{16}\.mp4$/.test(rows[ids[0]].src) && rows[ids[0]].src !== rows[ids[2]].src, 'random unique .mp4 names');
    ok(/^\/uploads\/videos\/thumbs\/[0-9a-f]{16}\.jpg$/.test(rows[ids[0]].thumb), 'JPEG poster stored in videos/thumbs');
    for (const id of [ids[0], ids[2]]) {
      const res = await fetch(`${server.base}${rows[id].src}`);
      ok(res.ok && res.headers.get('content-type').includes('mp4'), `video ${id} is served (${Math.round(Number(res.headers.get('content-length')) / 1024)} KB)`);
    }
    const jobB = js.find((j) => j.video_id === ids[1]);
    const srcDir = path.join(dataDir, 'video-sources');
    const left = files(srcDir);
    ok(left.length === 1 && left[0] === jobB.source, 'sources of ready videos deleted; failed source kept for retry');
    const pub2 = (await api('/api/videos')).data.map((v) => v.id);
    ok(pub2.includes(ids[0]) && pub2.includes(ids[2]) && !pub2.includes(ids[1]), 'public API: only ready videos (failed hidden)');
    const media = (await api('/api/media')).data.filter((m) => m.type === 'video').map((m) => m.id);
    ok(!media.includes(ids[1]) && media.includes(ids[0]), '/api/media: only ready videos');

    // --- 2. Retry: failed → processing → failed (still corrupt), then failed → processing → ready.
    const admin = (await api('/api/admin/videos', { session })).data.find((v) => v.id === ids[1]);
    ok(admin.job && admin.job.state === 'failed', 'Admin list carries the failed job for Retry');
    fs.writeFileSync(path.join(srcDir, jobB.source), clipC); // the owner's file is fine now
    const r = await api(`/api/admin/video-jobs/${admin.job.id}/retry`, { method: 'POST', session });
    ok(r.status === 200, 'retry accepted');
    ok(dumpDatabase(dataDir).videos.find((v) => v.id === ids[1]).status === 'processing', 'failed → processing');
    await waitFor(() => dumpDatabase(dataDir).videos.find((v) => v.id === ids[1]).status !== 'processing', 'retry finished');
    ok(dumpDatabase(dataDir).videos.find((v) => v.id === ids[1]).status === 'ready', 'processing → ready after retry');
    ok((await api(`/api/admin/video-jobs/${admin.job.id}/retry`, { method: 'POST', session })).status === 400, 'a finished job cannot be retried again');

    // --- 3. Restart while encoding.
    const big = fs.readFileSync(gen(dataDir, 'big.mp4', 25));
    const d = await upload(server, session, big, undefined, 'D');
    await waitFor(() => jobs(dataDir).some((j) => j.video_id === d.data.id && j.state === 'active'), 'D active');
    await sleep(800);
    server.child.kill('SIGKILL');
    await new Promise((res) => server.child.once('exit', res));
    ok(jobs(dataDir).find((j) => j.video_id === d.data.id).state === 'active', 'server killed mid-encode (job left active)');
    const before = files(path.join(dataDir, 'uploads', 'videos')).length;
    server = await startServer(dataDir, port, ENV);
    session = await login();
    await waitFor(() => ['done', 'failed'].includes(jobs(dataDir).find((j) => j.video_id === d.data.id).state), 'D resumed after restart', 240000);
    const dj = jobs(dataDir).find((j) => j.video_id === d.data.id);
    ok(dj.state === 'done' && dj.attempts === 2, `job resumed after restart and finished (attempts: ${dj.attempts})`);
    ok(files(path.join(dataDir, 'uploads', 'videos')).length === before + 1, 'processed exactly once (one new output file)');

    // --- 4. Ballina upload: old video stays until the new one is ready.
    const heroBefore = (await api('/api/settings')).data.hero_video;
    const h = await upload(server, session, clipC, '/api/admin/hero-video');
    ok(h.status === 200 && h.data.job && ['waiting', 'active'].includes(h.data.job.state), 'Ballina upload queued');
    ok((await api('/api/settings')).data.hero_video === heroBefore, 'homepage keeps the current video while processing');
    await waitFor(async () => (await api('/api/admin/hero-video/job', { session })).data.job?.state === 'done', 'hero done');
    const heroAfter = (await api('/api/settings')).data.hero_video;
    ok(/^\/uploads\/hero\/[0-9a-f]{16}\.mp4$/.test(heroAfter), `homepage switched to the optimized video (${heroAfter})`);

    // --- 5. Deleting a video that is still waiting cancels its job and removes its source.
    const e1 = await upload(server, session, big, undefined, 'E1');
    const e2 = await upload(server, session, clipC, undefined, 'E2');
    await api(`/api/admin/videos/${e2.data.id}`, { method: 'DELETE', session });
    await waitFor(() => jobs(dataDir).filter((j) => [e1.data.id, e2.data.id].includes(j.video_id)).every((j) => ['done', 'failed'].includes(j.state)), 'E jobs settled', 240000);
    ok(!dumpDatabase(dataDir).videos.some((v) => v.id === e2.data.id), 'deleted waiting video is gone');
    ok(files(srcDir).length === 0, 'no sources left behind');
  } finally {
    await stopServer(server);
    removeDir(dataDir);
    for (const f of fs.readdirSync(path.dirname(dataDir))) if (f.startsWith(path.basename(dataDir))) fs.rmSync(path.join(path.dirname(dataDir), f), { force: true, recursive: true });
  }
  console.log(`\nVIDEO QUEUE TEST PASSED (${passed} checks)`);
}

main().catch((e) => { console.error(`\nVIDEO QUEUE TEST FAILED: ${e.message}`); process.exit(1); });
