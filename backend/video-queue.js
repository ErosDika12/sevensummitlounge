/**
 * Durable, one-at-a-time video processing queue backed by the `video_jobs` table.
 *
 * - A job is claimed inside a transaction that holds a shared lock and checks no other job is
 *   active, so several app instances sharing the database never run two encoders at once.
 * - The active job writes a heartbeat every 15 s. An active job whose heartbeat is older than
 *   STALE_MS is treated as interrupted (crash, time limit, redeploy) and goes back to the queue, up
 *   to MAX_ATTEMPTS; then it is marked failed.
 * - Uploaded sources live in the private store (never publicly served) and are deleted only after
 *   the optimized MP4 and poster are stored and the database points to them. On failure the source
 *   is kept so the Admin can retry.
 *
 * On Vercel nothing runs between requests: an upload starts the work with waitUntil(), which keeps
 * the function alive after its answer was sent. If that function is cut off, the Admin's own status
 * checks (kick) and the daily cron job pick the queue up again.
 */
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { waitUntil } = require('@vercel/functions');
const db = require('./db');
const storage = require('./storage');
const { isVercel } = require('./env');
const { toUrl } = require('./upload');
const { optimizeVideo, VideoError } = require('./video-processor');
const { removeUnreferencedFiles } = require('./media-cleanup');

const MAX_ATTEMPTS = 3;
const HEARTBEAT_MS = 15 * 1000;
const STALE_MS = Number(process.env.VIDEO_JOB_STALE_MS) || 2 * 60 * 1000;
const TICK_MS = Number(process.env.VIDEO_QUEUE_TICK_MS) || 3000;
// A Vercel function may run 300 s. After this long, a run takes no further job from the queue.
const NEW_JOB_WITHIN_MS = isVercel ? 60 * 1000 : Infinity;

const sourceKey = (name) => `video-sources/${name}`;
const randomName = (ext) => `${crypto.randomBytes(8).toString('hex')}.${ext}`;

let running = false;
let timer = null;
let current = null; // { jobId, videoId, child, cancelled }

/** Starts working on the queue without making the caller wait. */
function kick() {
  const work = tick();
  if (isVercel) waitUntil(work);
}

async function enqueue({ target, videoId = null, source }) {
  const r = await db
    .prepare("INSERT INTO video_jobs (target, video_id, source, state, created_at) VALUES (?, ?, ?, 'waiting', ?)")
    .run(target, videoId, source, Date.now());
  const job = await db.prepare('SELECT * FROM video_jobs WHERE id = ?').get(r.lastInsertRowid);
  kick();
  return job;
}

/** Interrupted jobs (no heartbeat for STALE_MS) go back to the queue, or fail after MAX_ATTEMPTS. */
async function recoverStale(now = Date.now()) {
  const stale = await db
    .prepare("SELECT * FROM video_jobs WHERE state = 'active' AND COALESCE(heartbeat, started_at, 0) < ?")
    .all(now - STALE_MS);
  for (const job of stale) {
    if (current && current.jobId === job.id) continue;
    if (job.attempts >= MAX_ATTEMPTS) {
      await markFailed(job, 'Përpunimi u ndërpre disa herë.', 'interrupted too many times');
    } else {
      await db.prepare("UPDATE video_jobs SET state = 'waiting', heartbeat = NULL WHERE id = ? AND state = 'active'").run(job.id);
      console.warn(`[video-queue] job ${job.id} was interrupted; queued again (attempt ${job.attempts}/${MAX_ATTEMPTS})`);
    }
  }
}

const claim = db.transaction(async () => {
  await db.lock('video-queue');
  if (await db.prepare("SELECT 1 FROM video_jobs WHERE state = 'active'").get()) return null;
  const job = await db.prepare("SELECT * FROM video_jobs WHERE state = 'waiting' ORDER BY id LIMIT 1").get();
  if (!job) return null;
  const now = Date.now();
  await db.prepare("UPDATE video_jobs SET state = 'active', attempts = attempts + 1, started_at = ?, heartbeat = ? WHERE id = ?").run(now, now, job.id);
  return { ...job, attempts: job.attempts + 1 };
});

const markFailed = async (job, publicMessage, detail) => {
  await db.transaction(async () => {
    await db.prepare("UPDATE video_jobs SET state = 'failed', error = ?, finished_at = ?, heartbeat = NULL WHERE id = ?").run(publicMessage, Date.now(), job.id);
    if (job.target === 'gallery' && job.video_id) {
      await db.prepare("UPDATE videos SET status = 'failed', error = ? WHERE id = ?").run(publicMessage, job.video_id);
    }
  })();
  console.error(`[video-queue] job ${job.id} failed: ${detail}`);
};

async function tick() {
  if (running) return;
  running = true;
  const started = Date.now();
  try {
    await recoverStale();
    while (Date.now() - started < NEW_JOB_WITHIN_MS) {
      const job = await claim();
      if (!job) break;
      await processJob(job);
    }
  } catch (err) {
    console.error('[video-queue] tick error:', err.message);
  } finally {
    running = false;
  }
}

/** Marks the running job cancelled and stops its encoder. */
function cancelCurrent() {
  if (!current) return;
  current.cancelled = true;
  try {
    current.child?.kill('SIGKILL');
  } catch {
    /* already exited */
  }
}

/** Keeps the job marked as alive; stops it when its video was deleted through another instance. */
async function heartbeat(job) {
  try {
    await db.prepare("UPDATE video_jobs SET heartbeat = ? WHERE id = ? AND state = 'active'").run(Date.now(), job.id);
    if (job.target === 'gallery' && !(await db.prepare('SELECT 1 FROM videos WHERE id = ?').get(job.video_id))) {
      if (current?.jobId === job.id) cancelCurrent();
    }
  } catch (err) {
    console.error('[video-queue] heartbeat:', err.message);
  }
}

/** Points the database at the stored files. Returns what has to happen to the files around it. */
const publish = db.transaction(async (job, src, thumb) => {
  const out = { videoUsed: true, posterUsed: true, oldHero: '' };
  if (job.target === 'gallery') {
    const row = await db.prepare('SELECT thumb FROM videos WHERE id = ?').get(job.video_id);
    if (!row) {
      // deleted in the Admin while it was processing
      out.videoUsed = false;
      out.posterUsed = false;
    } else {
      out.posterUsed = !row.thumb; // the Admin had already chosen a poster
      await db.prepare("UPDATE videos SET src = ?, thumb = COALESCE(thumb, ?), status = 'ready', error = NULL WHERE id = ?").run(src, thumb, job.video_id);
    }
  } else {
    out.oldHero = (await db.prepare("SELECT value FROM settings WHERE key = 'hero_video'").get())?.value || '';
    const set = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value');
    await set.run('hero_video', src);
    await set.run('hero_video_poster', thumb);
    await set.run('hero_videos', '');
  }
  await db.prepare("UPDATE video_jobs SET state = 'done', error = NULL, result_src = ?, result_thumb = ?, finished_at = ?, heartbeat = NULL WHERE id = ?")
    .run(src, thumb, Date.now(), job.id);
  return out;
});

async function processJob(job) {
  const beat = setInterval(() => heartbeat(job), HEARTBEAT_MS);
  current = { jobId: job.id, videoId: job.video_id, child: null, cancelled: false };
  const started = Date.now();
  const folder = job.target === 'hero' ? 'hero' : 'videos';
  const src = toUrl(randomName('mp4'), folder);
  const thumb = toUrl(randomName('jpg'), job.target === 'hero' ? 'hero' : 'videos/thumbs');
  let stored = false;
  try {
    await storage.withTempDir(async (work) => {
      const input = path.join(work, 'source');
      const video = path.join(work, 'video.mp4');
      const poster = path.join(work, 'poster.jpg');
      if (!(await storage.readPrivate(sourceKey(job.source), input))) {
        throw new VideoError('source missing', 'Skedari origjinal mungon; ngarkojeni përsëri.');
      }
      const result = await optimizeVideo(input, video, poster, {
        onSpawn: (child) => {
          if (!current) return;
          current.child = child;
          if (current.cancelled) child.kill('SIGKILL');
        }
      });
      if (current.cancelled) throw new VideoError('cancelled', 'Përpunimi u anulua.');

      stored = true; // from here on a failure has to remove what was stored
      await storage.putPublic(src, video);
      await storage.putPublic(thumb, poster);
      const { videoUsed, posterUsed, oldHero } = await publish(job, src, thumb);
      stored = false;

      if (!videoUsed) await storage.removePublic(src);
      if (!posterUsed) await storage.removePublic(thumb);
      if (oldHero && oldHero !== src && oldHero.startsWith('/uploads/hero/')) await removeUnreferencedFiles([oldHero], null);
      // Only now, with the optimized file stored and referenced, is the original removed.
      await storage.removePrivate(sourceKey(job.source));
      console.log(
        `[video-queue] job ${job.id} ready in ${((Date.now() - started) / 1000).toFixed(1)} s: ` +
          `${result.source.video.width}x${result.source.video.height} -> ${result.output.video.width}x${result.output.video.height}, ` +
          `${(fs.statSync(video).size / 1048576).toFixed(1)} MB${result.hdr ? ', HDR tone-mapped' : ''}`
      );
    });
  } catch (err) {
    if (stored) {
      await storage.removePublic(src).catch(() => {});
      await storage.removePublic(thumb).catch(() => {});
    }
    // Published, and only the tidying up afterwards failed: the video is fine.
    const done = (await db.prepare('SELECT state FROM video_jobs WHERE id = ?').get(job.id))?.state === 'done';
    if (done) console.error(`[video-queue] job ${job.id} clean-up: ${err.message}`);
    else if (current.cancelled) await cancelJob(job);
    else await markFailed(job, err instanceof VideoError ? err.publicMessage : 'Përpunimi i videos dështoi.', err.message);
  } finally {
    clearInterval(beat);
    current = null;
  }
}

async function cancelJob(job) {
  await db.prepare("UPDATE video_jobs SET state = 'failed', error = 'Anuluar', finished_at = ?, heartbeat = NULL WHERE id = ?").run(Date.now(), job.id);
  await storage.removePrivate(sourceKey(job.source)).catch((err) => console.error('[video-queue]', err.message));
}

/** Admin retry of a failed job: back into the queue with its kept source. */
async function retry(jobId) {
  const job = await db.prepare('SELECT * FROM video_jobs WHERE id = ?').get(jobId);
  if (!job || job.state !== 'failed') return { ok: false, reason: 'not-failed' };
  if (!(await storage.privateExists(sourceKey(job.source)))) return { ok: false, reason: 'source-missing' };
  await db.transaction(async () => {
    await db.prepare("UPDATE video_jobs SET state = 'waiting', attempts = 0, error = NULL, finished_at = NULL WHERE id = ?").run(jobId);
    if (job.target === 'gallery' && job.video_id) {
      await db.prepare("UPDATE videos SET status = 'processing', error = NULL WHERE id = ?").run(job.video_id);
    }
  })();
  kick();
  return { ok: true };
}

/** A Gallery video deleted in the Admin: drop its queued job and source; stop it if it is encoding. */
async function cancelForVideo(videoId) {
  if (current && current.videoId === videoId) cancelCurrent();
  for (const job of await db.prepare("SELECT * FROM video_jobs WHERE video_id = ? AND state IN ('waiting', 'failed')").all(videoId)) {
    await cancelJob(job);
  }
}

/** Queue position for the Admin: 0 = encoding now, 1.. = waiting. */
async function jobStatus(job) {
  if (!job) return null;
  let position = null;
  if (job.state === 'waiting') {
    position = (await db.prepare("SELECT COUNT(*) AS n FROM video_jobs WHERE state = 'waiting' AND id < ?").get(job.id)).n + 1;
  }
  return { id: job.id, state: job.state, position, error: job.error, src: job.result_src, thumb: job.result_thumb };
}

/** Local server: look at the queue every few seconds. Not used on Vercel. */
function start() {
  if (timer) return;
  timer = setInterval(tick, TICK_MS);
  timer.unref?.();
  kick();
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { start, stop, kick, enqueue, retry, cancelForVideo, jobStatus, tick, recoverStale, isBusy: () => running };
