import { adminRoute, json } from "@/lib/api";
import { TABLES, castValue } from "@/lib/admin-schema";
import { query, queryOne } from "@/lib/db";

type Ctx = { params: Promise<{ table: string; id: string }> };

async function resolve(ctx: Ctx) {
  const { table, id } = await ctx.params;
  const def = TABLES[table];
  const num = Number(id);
  if (!def || !Number.isInteger(num)) return null;
  return { table, def, id: num };
}

/** Update some columns of one row. */
export const PATCH = adminRoute<Ctx>(async (req, ctx) => {
  const r = await resolve(ctx);
  if (!r) return json({ error: "Not found" }, 404);
  const body = await req.json();
  const sets: string[] = [];
  const params: unknown[] = [r.id];
  for (const [col, kind] of Object.entries(r.def.columns)) {
    if (body[col] === undefined) continue;
    const [expr, val] = castValue(col, kind, body[col], params.length + 1);
    sets.push(`${col} = ${expr}`);
    params.push(val);
  }
  if (!sets.length) return json({ error: "Nothing to save" }, 400);
  const row = await queryOne(`UPDATE ${r.table} SET ${sets.join(", ")} WHERE id = $1 RETURNING id`, params);
  if (!row) return json({ error: "Not found" }, 404);
  return json({ ok: true });
});

/** Delete one row, keeping a copy in trash for 30 days so it can be undone. */
export const DELETE = adminRoute<Ctx>(async (_req, ctx) => {
  const r = await resolve(ctx);
  if (!r) return json({ error: "Not found" }, 404);
  const row = await queryOne<Record<string, unknown>>(`SELECT * FROM ${r.table} WHERE id = $1`, [r.id]);
  if (!row) return json({ error: "Not found" }, 404);
  const children =
    r.table === "menu_categories" ? await query("SELECT * FROM menu_items WHERE category_id = $1", [r.id]) : [];
  const trash = await queryOne<{ id: number }>(
    "INSERT INTO trash (kind, payload) VALUES ($1, $2::jsonb) RETURNING id",
    [r.table, JSON.stringify({ row, children })]
  );
  await query(`DELETE FROM ${r.table} WHERE id = $1`, [r.id]);
  return json({ ok: true, trashId: trash!.id });
});
