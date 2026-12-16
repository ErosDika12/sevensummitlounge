const crypto = require('crypto');
const { Router } = require('express');
const db = require('../db');
const storage = require('../storage');
const { backupNow } = require('../backup');
const { forgetOldAttempts } = require('../middleware/rateLimit');
const { asyncRouter } = require('../middleware/async');
const videoQueue = require('../video-queue');

const router = asyncRouter(Router());
const DAY_MS = 24 * 60 * 60 * 1000;

/** Vercel Cron sends "Authorization: Bearer <CRON_SECRET>". Without a secret nothing is allowed. */
function fromCron(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const hash = (v) => crypto.createHash('sha256').update(String(v || '')).digest();
  return crypto.timingSafeEqual(hash(req.headers.authorization), hash(`Bearer ${secret}`));
}

/** Uploads that were sent to the private store but never used by any route or video job. */
async function removeAbandonedUploads() {
  const cutoff = Date.now() - DAY_MS;
  const inQueue = new Set((await db.prepare("SELECT source FROM video_jobs WHERE state <> 'done'").all()).map((j) => `video-sources/${j.source}`));
  const files = [...(await storage.listPrivate('incoming/')), ...(await storage.listPrivate('video-sources/'))];
  const abandoned = files.filter((f) => f.at < cutoff && !inQueue.has(f.key));
  for (const f of abandoned) await storage.removePrivate(f.key);
  return abandoned.length;
}

// Once a day: database backup first, then housekeeping.
router.get('/daily', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!fromCron(req)) return res.status(401).json({ error: 'Unauthorized' });
  const backup = await backupNow();
  const abandonedUploads = await removeAbandonedUploads();
  await forgetOldAttempts();
  videoQueue.kick();
  res.json({ ok: true, backup, abandonedUploads });
});

module.exports = router;
