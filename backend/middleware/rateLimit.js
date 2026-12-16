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
const emailKey = (req) => (normalizeEmail(req) ? `email:${normalizeEmail(req)}` : null);

/** Failed logins for one key inside the current window; undefined when there are none. */
const getRecord = (key) =>
  db.prepare('SELECT started_at, count FROM login_attempts WHERE key = ? AND started_at > ?').get(key, Date.now() - LOGIN_WINDOW_MS);

const msUntilReset = (record) => Math.max(0, LOGIN_WINDOW_MS - (Date.now() - record.started_at));

/**
 * Only FAILED login attempts count toward the lockout: this middleware
 * just checks the current state, it never increments anything. A burst of
 * successful logins (e.g. this account being used for routine admin work,
 * or test scripts) must never trip the limiter; only wrong-password/
 * wrong-email attempts should. See recordLoginFailure/recordLoginSuccess.
 */
async function loginRateLimit(req, res, next) {
  const ipRecord = await getRecord(ipKey(req));
  const emailRecord = emailKey(req) ? await getRecord(emailKey(req)) : null;

  const ipBlocked = ipRecord && ipRecord.count >= LOGIN_MAX_ATTEMPTS_PER_IP;
  const emailBlocked = emailRecord && emailRecord.count >= LOGIN_MAX_ATTEMPTS_PER_EMAIL;

  if (ipBlocked || emailBlocked) {
    const retryMs = Math.max(ipBlocked ? msUntilReset(ipRecord) : 0, emailBlocked ? msUntilReset(emailRecord) : 0);
    res.setHeader('Retry-After', String(Math.ceil(retryMs / 1000)));
    return res.status(429).json({ error: 'Shumë përpjekje. Provoni përsëri më vonë.', retryAfterSeconds: Math.ceil(retryMs / 1000) });
  }
  next();
}

/** Call on a failed login (wrong password, unknown email, suspended account). */
async function recordLoginFailure(req) {
  const now = Date.now();
  for (const key of [ipKey(req), emailKey(req)].filter(Boolean)) {
    // One statement, so two failures at the same moment are both counted.
    await db.prepare(
      `INSERT INTO login_attempts (key, started_at, count) VALUES (?, ?, 1)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN login_attempts.started_at > ? THEN login_attempts.count + 1 ELSE 1 END,
         started_at = CASE WHEN login_attempts.started_at > ? THEN login_attempts.started_at ELSE excluded.started_at END`
    ).run(key, now, now - LOGIN_WINDOW_MS, now - LOGIN_WINDOW_MS);
  }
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

module.exports = { loginRateLimit, recordLoginFailure, recordLoginSuccess, forgetOldAttempts, clientIp };
