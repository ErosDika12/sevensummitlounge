import { adminRoute, json } from "@/lib/api";
import { TABLES } from "@/lib/admin-schema";
import { query, queryOne } from "@/lib/db";

/** Restores a deleted row (and a category's items) from trash. */
export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (_req, ctx) => {
  const id = Number((await ctx.params).id);
  const t = await queryOne<{ kind: string; payload: { row: unknown; children: unknown[] } }>(
    "SELECT kind, payload FROM trash WHERE id = $1",
    [id]
  );
  if (!t || !TABLES[t.kind]) return json({ error: "Nothing to undo" }, 404);
  const restore = (table: string, row: unknown) =>
    query(`INSERT INTO ${table} SELECT * FROM jsonb_populate_record(NULL::${table}, $1::jsonb) ON CONFLICT (id) DO NOTHING`, [
      JSON.stringify(row),
    ]);
  await restore(t.kind, t.payload.row);
  for (const child of t.payload.children ?? []) await restore("menu_items", child);
  await query("DELETE FROM trash WHERE id = $1", [id]);
  return json({ ok: true });
});
