import { headers } from "next/headers";
import { adminEmail, clientKey, createToken, ensureAdmin, sameOrigin, setSessionCookie, verifyPassword } from "@/lib/auth";
import { json } from "@/lib/api";
import { queryOne } from "@/lib/db";
import { clear, hit, isLimited } from "@/lib/ratelimit";

const WINDOW = 15 * 60 * 1000;

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "Bad origin" }, 403);
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(body.password ?? "").slice(0, 200);
  const ipKey = `login:ip:${clientKey(await headers())}`;
  const emailKey = `login:email:${email}`;

  if ((await isLimited(ipKey, 10, WINDOW)) || (await isLimited(emailKey, 5, WINDOW))) {
    return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
  }

  await ensureAdmin();
  const row = await queryOne<{ id: number; password_hash: string; token_version: number }>(
    "SELECT id, password_hash, token_version FROM admins WHERE email = $1",
    [email || adminEmail() + "-never"]
  );
  if (!row || !verifyPassword(password, row.password_hash)) {
    await hit(ipKey, WINDOW);
    await hit(emailKey, WINDOW);
    return json({ error: "Wrong email or password." }, 401);
  }
  await clear(emailKey);
  await setSessionCookie(createToken(row.id, row.token_version));
  return json({ ok: true });
}
