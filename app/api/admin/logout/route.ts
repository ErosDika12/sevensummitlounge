import { cookies } from "next/headers";
import { COOKIE } from "@/lib/auth";
import { adminRoute, json } from "@/lib/api";
import { query } from "@/lib/db";

export const POST = adminRoute(async (_req, _ctx, admin) => {
  // Bumping token_version signs out every device, like Menata.
  await query("UPDATE admins SET token_version = token_version + 1 WHERE id = $1", [admin.id]);
  (await cookies()).delete(COOKIE);
  return json({ ok: true });
});
