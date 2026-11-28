import { cookies, headers } from "next/headers";
import {
  DEVICE_COOKIE,
  adminEmail,
  clientKey,
  createToken,
  ensureAdmin,
  isTrustedDevice,
  sameOrigin,
  setDeviceCookie,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { json } from "@/lib/api";
import { queryOne } from "@/lib/db";
import { clear, hit } from "@/lib/ratelimit";

const WINDOW = 15 * 60 * 1000;

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(body.password ?? "").slice(0, 200);
  const ip = clientKey(await headers());
  const ipKey = `login:ip:${ip}`;
  // Keyed on email + IP so an attacker elsewhere can't lock the owner out.
  const emailKey = `login:email:${email}:${ip}`;
  // Account-wide ceiling caps distributed guessing. Browsers that logged in before (trusted device) skip it,
  // so an attacker can't lock the owner out.
  const accountKey = `login:account:${email}`;

  // Cheap per-IP and per-email+IP limits first (atomic count, then check), before any DB lookup or scrypt.
  const ipCount = await hit(ipKey, WINDOW);
  const emailCount = await hit(emailKey, WINDOW);
  if (ipCount > 10 || emailCount > 5) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);

  await ensureAdmin();
  const row = await queryOne<{ id: number; password_hash: string; token_version: number }>(
    "SELECT id, password_hash, token_version FROM admins WHERE email = $1",
    [email || adminEmail() + "-never"]
  );
  const trusted = isTrustedDevice((await cookies()).get(DEVICE_COOKIE)?.value, row);
  if (!trusted && (await hit(accountKey, WINDOW)) > 50) {
    return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
  }

  if (!row || !verifyPassword(password, row.password_hash)) {
    return json({ error: "Wrong email or password." }, 401);
  }
  await clear(emailKey);
  await clear(ipKey);
  await setSessionCookie(createToken(row.id, row.token_version));
  await setDeviceCookie(row.id, row.password_hash);
  return json({ ok: true });
}
