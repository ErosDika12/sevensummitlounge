import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { query, queryOne } from "./db";

/**
 * Ported from Taverna Menata's backend (password.js, middleware/auth.js):
 * scrypt hashes, HMAC-signed tokens from ADMIN_SECRET only, token_version
 * to revoke every session at once, 45 min sliding session, 5 h hard cap.
 */

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
export const COOKIE = "ssl_admin";
const IDLE_MS = 45 * 60 * 1000;
const MAX_MS = 5 * 60 * 60 * 1000;
const isProd = process.env.NODE_ENV === "production";
const LOCAL_DEV_PASSWORD = "local-dev-admin-change-me";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const { N, r, p, keylen } = SCRYPT;
  const hash = crypto.scryptSync(password, salt, keylen, { N, r, p, maxmem: 128 * N * r * 2 });
  return `scrypt$${N}$${r}$${p}$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltHex, hashHex] = parts;
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: 128 * Number(n) * Number(r) * 2,
  });
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

let devSecret: string | null = null;
function secret(): string {
  const s = process.env.ADMIN_SECRET;
  if (s && s.length >= 32) return s;
  if (isProd) throw new Error("ADMIN_SECRET is missing or shorter than 32 characters.");
  devSecret ??= crypto.randomBytes(48).toString("hex");
  return devSecret;
}

const sign = (body: string) => crypto.createHmac("sha256", secret()).update(body).digest("base64url");

type TokenBody = { id: number; v: number; iat: number; exp: number };

export function createToken(id: number, v: number, iat = Date.now()): string {
  const body: TokenBody = { id, v, iat, exp: Math.min(Date.now() + IDLE_MS, iat + MAX_MS) };
  const encoded = Buffer.from(JSON.stringify(body)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

function readToken(token: string | undefined): TokenBody | null {
  if (!token) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = Buffer.from(sign(encoded));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const body = JSON.parse(Buffer.from(encoded, "base64url").toString()) as TokenBody;
    if (Date.now() > body.exp || Date.now() > body.iat + MAX_MS) return null;
    return body;
  } catch {
    return null;
  }
}

export function adminEmail(): string {
  return (process.env.ADMIN_EMAIL || "admin@sevensummits.local").trim().toLowerCase();
}

/** Creates the admin account from ADMIN_PASSWORD on first login attempt (never overwrites a password changed in the UI). */
let adminEnsured = false;
export async function ensureAdmin(): Promise<void> {
  // Runs once per server instance: the scrypt check below is deliberately slow.
  if (adminEnsured) return;
  const email = adminEmail();
  const envPw = process.env.ADMIN_PASSWORD;
  if (isProd && (!envPw || envPw.length < 12)) {
    throw new Error("ADMIN_PASSWORD is missing or shorter than 12 characters.");
  }
  const password = envPw || LOCAL_DEV_PASSWORD;
  const row = await queryOne<{ id: number; password_hash: string; password_source: string }>(
    "SELECT id, password_hash, password_source FROM admins ORDER BY id LIMIT 1"
  );
  if (!row) {
    await query("INSERT INTO admins (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING", [
      email,
      hashPassword(password),
    ]);
    adminEnsured = true;
    return;
  }
  if (row.password_source === "env" && !verifyPassword(password, row.password_hash)) {
    // The env password was rotated: adopt it and sign everyone out.
    await query("UPDATE admins SET password_hash = $1, email = $2, token_version = token_version + 1 WHERE id = $3", [
      hashPassword(password),
      email,
      row.id,
    ]);
  }
  adminEnsured = true;
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/",
    maxAge: MAX_MS / 1000,
  });
}

export type Admin = { id: number; email: string };

/** Returns the signed-in admin and slides the session forward, or null. */
export async function getAdmin(opts: { renew?: boolean } = {}): Promise<Admin | null> {
  const jar = await cookies();
  const body = readToken(jar.get(COOKIE)?.value);
  if (!body) return null;
  const row = await queryOne<{ id: number; email: string; token_version: number }>(
    "SELECT id, email, token_version FROM admins WHERE id = $1",
    [body.id]
  );
  if (!row || row.token_version !== body.v) return null;
  if (opts.renew) {
    try {
      await setSessionCookie(createToken(row.id, row.token_version, body.iat));
    } catch {
      // Cookies can't be set while rendering a Server Component; route handlers renew instead.
    }
  }
  return { id: row.id, email: row.email };
}

/** Same-origin check for every mutating admin request (CSRF defence on top of SameSite=Strict). */
export async function sameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function clientKey(h: Headers): string {
  // On Vercel, x-forwarded-for is set by the platform edge and can be trusted.
  // Only trusted on Vercel, where the edge sets it. Elsewhere (local dev) every request shares one key.
  const ip = (process.env.VERCEL ? h.get("x-forwarded-for")?.split(",")[0]?.trim() : null) || "local";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

/* Trusted device: set after a successful login, lets that browser skip the account-wide attempt ceiling.
   Bound to the admin id and to the current password hash, so changing the password revokes every device. */
export const DEVICE_COOKIE = "ssl_device";
const DEVICE_DAYS = 180;

const passwordTag = (passwordHash: string) => crypto.createHash("sha256").update(passwordHash).digest("base64url").slice(0, 16);
const deviceSig = (body: string) => crypto.createHmac("sha256", secret()).update(`device:${body}`).digest("base64url");

export function createDeviceToken(adminId: number, passwordHash: string): string {
  const body = Buffer.from(JSON.stringify({ d: adminId, p: passwordTag(passwordHash), exp: Date.now() + DEVICE_DAYS * 864e5 })).toString("base64url");
  return `${body}.${deviceSig(body)}`;
}

export function isTrustedDevice(token: string | undefined, admin: { id: number; password_hash: string } | null): boolean {
  if (!token || !admin) return false;
  const [body, sig] = token.split(".");
  if (!body || !sig) return false;
  const expected = Buffer.from(deviceSig(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return false;
  try {
    const t = JSON.parse(Buffer.from(body, "base64url").toString()) as { d: number; p: string; exp: number };
    return t.d === admin.id && t.p === passwordTag(admin.password_hash) && Date.now() < t.exp;
  } catch {
    return false;
  }
}

export async function setDeviceCookie(adminId: number, passwordHash: string) {
  (await cookies()).set(DEVICE_COOKIE, createDeviceToken(adminId, passwordHash), {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/api/admin/login",
    maxAge: DEVICE_DAYS * 86400,
  });
}
