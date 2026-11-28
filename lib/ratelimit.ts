import "server-only";
import { query } from "./db";

/** Fixed-window counters stored in Postgres (in-memory maps don't survive serverless cold starts). */

/** Atomically counts one attempt and returns the count in the current window. */
export async function hit(key: string, windowMs: number): Promise<number> {
  const rows = await query<{ count: number }>(
    `INSERT INTO rate_limits (key, count, window_start) VALUES ($1, 1, now())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start < now() - ($2::int * interval '1 millisecond') THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.window_start < now() - ($2::int * interval '1 millisecond') THEN now() ELSE rate_limits.window_start END
     RETURNING count`,
    [key, windowMs]
  );
  return rows[0]?.count ?? 1;
}

export async function clear(key: string): Promise<void> {
  await query("DELETE FROM rate_limits WHERE key = $1", [key]);
}
