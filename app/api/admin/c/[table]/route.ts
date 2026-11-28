import { adminRoute, json } from "@/lib/api";
import { TABLES, castValue, ValidationError } from "@/lib/admin-schema";
import { query, queryOne } from "@/lib/db";

type Ctx = { params: Promise<{ table: string }> };

/** Create a row. */
export const POST = adminRoute<Ctx>(async (req, ctx) => {
  const { table } = await ctx.params;
  const def = TABLES[table];
  if (!def || !def.insertable) return json({ error: "Unknown list" }, 404);
  const body = await req.json();
  for (const r of def.required) if (body[r] === undefined) throw new ValidationError(`${r}: required`);
  const cols: string[] = [];
  const exprs: string[] = [];
  const params: unknown[] = [];
  for (const [col, kind] of Object.entries(def.columns)) {
    if (body[col] === undefined) continue;
    const [expr, val] = castValue(col, kind, body[col], params.length + 1);
    cols.push(col);
    exprs.push(expr);
    params.push(val);
  }
  if (def.sortable && body.sort === undefined) {
    cols.push("sort");
    exprs.push(`(SELECT COALESCE(MAX(sort), -1) + 1 FROM ${table})`);
  }
  const row = await queryOne<{ id: number }>(
    `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${exprs.join(", ")}) RETURNING id`,
    params
  );
  return json({ id: row!.id });
});

/** Reorder: body { ids: number[] } in the new order. */
export const PUT = adminRoute<Ctx>(async (req, ctx) => {
  const { table } = await ctx.params;
  const def = TABLES[table];
  if (!def || !def.sortable) return json({ error: "Unknown list" }, 404);
  const { ids } = await req.json();
  if (!Array.isArray(ids) || !ids.every(Number.isInteger)) return json({ error: "Bad order" }, 400);
  await query(
    `UPDATE ${table} AS t SET sort = o.pos - 1 FROM unnest($1::int[]) WITH ORDINALITY AS o(id, pos) WHERE t.id = o.id`,
    [ids]
  );
  return json({ ok: true });
});
