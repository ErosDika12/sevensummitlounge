const db = require('../db');
const { verifyAdminToken, createAdminToken } = require('./auth');

const COOKIE_NAME = 'seven_summits_admin_session';

function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  const out = {};
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      out[key] = part.slice(eq + 1).trim();
    }
  }
  return out;
}

function readToken(req) {
  const cookies = parseCookies(req);
  if (cookies[COOKIE_NAME]) return cookies[COOKIE_NAME];
  // Legacy bearer-header support is intentionally NOT provided: the token
  // now lives only in an HttpOnly cookie the browser controls, never in JS.
  return null;
}

/**
 * Authorization is derived ONLY from the current admins row, read fresh on
 * every request. A valid, unexpired token proves which admin is making the
 * request and at what token_version it was issued; it is never trusted for
 * role, status, email or name, and it can NEVER create or recreate an admin
 * record. If the admin row is missing, suspended, or its token_version has
 * since been bumped (logout/password-change/suspend all bump it), this is
 * a 401: full stop, no fallback reconstruction from token claims.
 */
async function resolveSession(token) {
  const verified = verifyAdminToken(token);
  if (!verified) return null;

  const admin = await db.prepare('SELECT * FROM admins WHERE id = ?').get(verified.adminId);
  if (!admin || admin.status !== 'active') return null;
  if ((admin.token_version ?? 1) !== verified.v) return null;
  return { admin, st: verified.st, exp: verified.exp };
}

async function getAdminFromToken(token) {
  return (await resolveSession(token))?.admin ?? null;
}

function isSecureRequest(req) {
  return req.secure || req.headers['x-forwarded-proto'] === 'https' || db.isProduction;
}

function setSessionCookie(req, res, token, exp) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Expires=${new Date(exp).toUTCString()}`
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [`${COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Expires=Thu, 01 Jan 1970 00:00:00 GMT'];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

/**
 * Sliding session. Every authenticated request pushes the expiry 45 minutes
 * ahead (a fresh token + cookie), EXCEPT background polling, which marks
 * itself with X-Session-Passive: 1: otherwise the notification poll would
 * keep an abandoned tab logged in forever. The remaining lifetime is sent in
 * X-Session-Expires-In (ms, relative, so client clock skew does not matter).
 */
async function attachAdmin(req, res, next) {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: 'Nuk jeni të kyçur.' });

  const session = await resolveSession(token);
  if (!session) return res.status(401).json({ error: 'Nuk jeni të kyçur.' });

  let exp = session.exp;
  if (req.headers['x-session-passive'] !== '1') {
    const renewed = createAdminToken(session.admin.id, session.admin.token_version ?? 1, session.st);
    setSessionCookie(req, res, renewed.token, renewed.exp);
    exp = renewed.exp;
  }
  res.setHeader('X-Session-Expires-In', String(Math.max(0, exp - Date.now())));

  req.admin = session.admin;
  next();
}

function requireMainAdmin(req, res, next) {
  if (!req.admin) return res.status(401).json({ error: 'Nuk jeni të kyçur.' });
  if (req.admin.role !== 'main_admin') {
    return res.status(403).json({ error: 'Vetëm administratori kryesor ka qasje në këtë seksion.' });
  }
  next();
}

module.exports = {
  attachAdmin,
  requireMainAdmin,
  getAdminFromToken,
  setSessionCookie,
  clearSessionCookie,
  COOKIE_NAME,
  parseCookies
};
