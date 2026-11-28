import "server-only";
import { query, queryOne } from "./db";

/** Fixed-window counter stored in Postgres (in-memory maps don't survive serverless cold starts). */
export async function isLimited(key: string, max: number, windowMs: number): Promise<boolean> {
  const row = await queryOne<{ count: number; window_start: string }>(
    "SELECT count, window_start FROM rate_limits WHERE key = $1",
    [key]
  );
  if (!row) return false;
  if (Date.now() - new Date(row.window_start).getTime() > windowMs) return false;
  return row.count >= max;
}

export async function hit(key: string, windowMs: number): Promise<void> {
  await query(
    `INSERT INTO rate_limits (key, count, window_start) VALUES ($1, 1, now())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start < now() - ($2::int * interval '1 millisecond') THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.window_start < now() - ($2::int * interval '1 millisecond') THEN now() ELSE rate_limits.window_start END`,
    [key, windowMs]
  );
}

export async function clear(key: string): Promise<void> {
  await query("DELETE FROM rate_limits WHERE key = $1", [key]);
}
