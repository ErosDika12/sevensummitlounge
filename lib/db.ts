import "server-only";
import { MIGRATIONS } from "@/db/migrations";

/**
 * One tiny query interface for both environments:
 * - Production / Vercel: Neon Postgres over HTTP (DATABASE_URL).
 * - Local development: embedded Postgres (PGlite) stored in ./.data/pglite.
 * Same SQL runs on both. Migrations run once per database, like Menata.
 */
type Row = Record<string, unknown>;
type Runner = (text: string, params?: unknown[]) => Promise<Row[]>;

let runnerPromise: Promise<Runner> | null = null;

async function createRunner(): Promise<Runner> {
  // Preview deployments share the production DATABASE_URL. PREVIEW_DB=pglite gives a preview its own
  // throwaway embedded database (in /tmp on Vercel), so preview migrations never touch production data.
  const isolated = process.env.PREVIEW_DB === "pglite";
  const url = isolated ? "" : process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(url);
    return async (text, params = []) => (await sql.query(text, params)) as Row[];
  }
  if (process.env.VERCEL && !isolated) {
    throw new Error("DATABASE_URL is not set. Connect a Postgres database to the Vercel project.");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const g = globalThis as unknown as { __pglite?: InstanceType<typeof PGlite> };
  if (!g.__pglite) {
    const fs = await import("node:fs");
    const dir = process.env.VERCEL ? "/tmp/pglite" : "./.data/pglite";
    fs.mkdirSync(dir.replace(/\/pglite$/, ""), { recursive: true });
    g.__pglite = new PGlite(dir);
  }
  const db = g.__pglite;
  return async (text, params = []) => (await db.query<Row>(text, params)).rows;
}

async function migrate(run: Runner) {
  await run("CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
  const done = new Set((await run("SELECT id FROM schema_migrations")).map((r) => String(r.id)));
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    // Claim the id first so two cold starts can't both run the same migration.
    const claimed = await run(
      "INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id",
      [m.id]
    );
    if (claimed.length === 0) continue;
    try {
      for (const stmt of m.statements) await run(stmt.sql, stmt.params ?? []);
    } catch (err) {
      await run("DELETE FROM schema_migrations WHERE id = $1", [m.id]);
      throw err;
    }
  }
}

function getRunner(): Promise<Runner> {
  if (!runnerPromise) {
    runnerPromise = (async () => {
      const run = await createRunner();
      await migrate(run);
      return run;
    })().catch((err) => {
      runnerPromise = null;
      throw err;
    });
  }
  return runnerPromise;
}

export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const run = await getRunner();
  return (await run(text, params)) as T[];
}

export async function queryOne<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
