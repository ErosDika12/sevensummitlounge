import { adminRoute, json } from "@/lib/api";
import { query } from "@/lib/db";

const KEYS = ["business", "home", "story", "hero", "seo", "legal", "ui", "spaces", "seasonal"];
const EM_DASH = String.fromCharCode(0x2014);

export const PUT = adminRoute<{ params: Promise<{ key: string }> }>(async (req, ctx) => {
  const { key } = await ctx.params;
  if (!KEYS.includes(key)) return json({ error: "Unknown section" }, 404);
  const raw = await req.text();
  if (raw.length > 200_000) return json({ error: "Too large" }, 413);
  const value = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value)) return json({ error: "Invalid content" }, 400);
  // House style: no em dashes anywhere on the site. Replace silently with a comma.
  const cleaned = JSON.parse(JSON.stringify(value).replaceAll(EM_DASH, ","));
  await query(
    "INSERT INTO settings (key, value) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now()",
    [key, JSON.stringify(cleaned)]
  );
  return json({ ok: true });
});
