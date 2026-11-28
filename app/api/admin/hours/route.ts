import { adminRoute, json } from "@/lib/api";
import { query } from "@/lib/db";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const PUT = adminRoute(async (req) => {
  const rows = await req.json();
  if (!Array.isArray(rows) || rows.length !== 7) return json({ error: "Seven days required" }, 400);
  for (const r of rows) {
    if (!Number.isInteger(r.weekday) || r.weekday < 0 || r.weekday > 6) return json({ error: "Bad day" }, 400);
    if (typeof r.closed !== "boolean") return json({ error: "Bad closed flag" }, 400);
    if (!TIME.test(r.opens) || !TIME.test(r.closes)) return json({ error: "Use 24-hour times like 07:00" }, 400);
  }
  for (const r of rows) {
    await query("UPDATE opening_hours SET opens = $2, closes = $3, closed = $4 WHERE weekday = $1", [
      r.weekday,
      r.opens,
      r.closes,
      r.closed,
    ]);
  }
  return json({ ok: true });
});
