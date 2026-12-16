const db = require('../db');
const { isVercel } = require('../env');

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS_PER_IP = 10;
const LOGIN_MAX_ATTEMPTS_PER_EMAIL = 5;

// Only trust a forwarded-for header when we know the deployment platform
// sets it itself (Vercel overwrites it on every request): never trust an arbitrary client-supplied X-Forwarded-For,
// which is otherwise trivial to spoof to defeat per-IP throttling.
function clientIp(req) {
  if (isVercel) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      // First entry = the client address as seen by the platform's edge.
      return forwarded.split(',')[0].trim();
    }
  }
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

function normalizeEmail(req) {
  return String(req.body?.email || '').trim().toLowerCase().slice(0, 254);
}

const ipKey = (req) => `ip:${clientIp(req)}`;
const emailKey = (req) => `email:${normalizeEmail(req)}`;

/**
 * Counts one attempt for a key and returns its counter, in one statement: parallel requests each
 * get their own number, so a burst cannot pass the limit together.
 */
function countAttempt(key) {
  const now = Date.now();
  return db.prepare(
    `INSERT INTO login_attempts (key, started_at, count) VALUES (?, ?, 1)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN login_attempts.started_at > ? THEN login_attempts.count + 1 ELSE 1 END,
       started_at = CASE WHEN login_attempts.started_at > ? THEN login_attempts.started_at ELSE excluded.started_at END
     RETURNING started_at, count`
  ).get(key, now, now - LOGIN_WINDOW_MS, now - LOGIN_WINDOW_MS);
}

/**
 * Every login is counted BEFORE the password is checked, and a successful one clears the counters
 * again (recordLoginSuccess). So only failed logins add up, and normal admin work never trips the limit.
 */
async function loginRateLimit(req, res, next) {
  if (!normalizeEmail(req) || !req.body?.password) return next(); // the route answers "fill in both"
  const ip = await countAttempt(ipKey(req));
  const email = await countAttempt(emailKey(req));
  const blocked = [ip.count > LOGIN_MAX_ATTEMPTS_PER_IP && ip, email.count > LOGIN_MAX_ATTEMPTS_PER_EMAIL && email].filter(Boolean);
  if (blocked.length) {
    const retryMs = Math.max(...blocked.map((r) => LOGIN_WINDOW_MS - (Date.now() - r.started_at)), 0);
    const seconds = Math.ceil(retryMs / 1000);
    res.setHeader('Retry-After', String(seconds));
    return res.status(429).json({ error: 'Shumë përpjekje. Provoni përsëri më vonë.', retryAfterSeconds: seconds });
  }
  next();
}

/**
 * Call on a successful login. Clears this email's failure counter outright
 * (the legitimate owner just proved who they are) and the IP's too: a
 * shared IP (office Wi-Fi, etc.) having one successful login shouldn't
 * leave a stale failure count sitting there either. This is NOT a
 * whitelist/bypass: it only ever resets a counter in response to a
 * correctly authenticated request that already passed the password check;
 * it grants no access on its own and an attacker who can't authenticate
 * never reaches this function.
 */
async function recordLoginSuccess(req) {
  await db.prepare('DELETE FROM login_attempts WHERE key = ? OR key = ?').run(ipKey(req), emailKey(req));
}

/** Daily clean-up: counters whose window is over. */
async function forgetOldAttempts() {
  await db.prepare('DELETE FROM login_attempts WHERE started_at < ?').run(Date.now() - LOGIN_WINDOW_MS);
}

module.exports = { loginRateLimit, recordLoginSuccess, forgetOldAttempts, clientIp };
