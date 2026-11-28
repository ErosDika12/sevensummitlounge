import { adminRoute, json } from "@/lib/api";
import { createToken, hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import { queryOne } from "@/lib/db";

export const PUT = adminRoute(async (req, _ctx, admin) => {
  const { current, next } = await req.json();
  if (typeof next !== "string" || next.length < 12) return json({ error: "The new password needs at least 12 characters." }, 400);
  const row = await queryOne<{ password_hash: string }>("SELECT password_hash FROM admins WHERE id = $1", [admin.id]);
  if (!row || !verifyPassword(String(current ?? ""), row.password_hash)) {
    return json({ error: "The current password is wrong." }, 400);
  }
  const updated = await queryOne<{ token_version: number }>(
    "UPDATE admins SET password_hash = $1, password_source = 'user', token_version = token_version + 1 WHERE id = $2 RETURNING token_version",
    [hashPassword(next), admin.id]
  );
  await setSessionCookie(createToken(admin.id, updated!.token_version));
  return json({ ok: true });
});
