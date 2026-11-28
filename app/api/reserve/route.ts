import { headers } from "next/headers";
import { json } from "@/lib/api";
import { clientKey, sameOrigin } from "@/lib/auth";
import { getSettings } from "@/lib/content";
import { queryOne } from "@/lib/db";
import { hit, isLimited } from "@/lib/ratelimit";
import { filled } from "@/lib/types";

const HOUR = 60 * 60 * 1000;

function bad(field: string) {
  return json({ error: "invalid", field }, 400);
}

export async function POST(req: Request) {
  if (!(await sameOrigin())) return json({ error: "origin" }, 403);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("form");

  // Honeypot: real people never fill the hidden "company" field. Pretend success.
  if (typeof body.company === "string" && body.company.trim() !== "") return json({ ok: true });

  const key = `reserve:${clientKey(await headers())}`;
  if (await isLimited(key, 5, HOUR)) return json({ error: "rate" }, 429);

  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const date = String(body.date ?? "");
  const time = String(body.time ?? "");
  const guests = Number(body.guests);
  const note = String(body.note ?? "").trim();
  const lang = body.lang === "en" ? "en" : "sq";

  if (name.length < 2 || name.length > 80) return bad("name");
  if (!/^\+?[0-9 ()-]{6,20}$/.test(phone)) return bad("phone");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return bad("date");
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Belgrade" });
  const max = new Date(Date.now() + 180 * 24 * HOUR).toISOString().slice(0, 10);
  if (date < today || date > max) return bad("date");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return bad("time");
  if (!Number.isInteger(guests) || guests < 1 || guests > 40) return bad("guests");
  if (note.length > 500) return bad("note");

  await hit(key, HOUR);
  const row = await queryOne<{ id: number }>(
    "INSERT INTO reservations (name, phone, res_date, res_time, guests, note, lang) VALUES ($1,$2,$3::date,$4,$5,$6,$7) RETURNING id",
    [name, phone, date, time, guests, note, lang]
  );

  await notifyOwner({ id: row!.id, name, phone, date, time, guests, note }).catch((err) => {
    console.error("Reservation email failed", err);
  });
  return json({ ok: true });
}

async function notifyOwner(r: { id: number; name: string; phone: string; date: string; time: string; guests: number; note: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const settings = await getSettings();
  const to = process.env.OWNER_NOTIFY_EMAIL || settings.business.ownerEmail;
  if (!apiKey || !filled(to)) return;
  const from = process.env.RESEND_FROM || "Seven Summits Lounge <onboarding@resend.dev>";
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const site = process.env.SITE_URL || "";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `Rezervim i ri: ${r.name}, ${r.date} ${r.time}, ${r.guests} veta`,
      html: `<p><strong>Rezervim i ri / New reservation</strong></p>
<p>${esc(r.name)}<br>${esc(r.phone)}<br>${r.date} ${r.time}<br>${r.guests} veta / guests</p>
${r.note ? `<p>${esc(r.note)}</p>` : ""}
<p><a href="${site}/admin/reservations">Hape në admin / Open in admin</a></p>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}
