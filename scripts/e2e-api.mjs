// End-to-end check of the admin API and reservation endpoint against a running server.
// Usage: node --env-file=.env.local scripts/e2e-api.mjs [baseUrl]
import sharp from "sharp";

const BASE = process.argv[2] || "http://localhost:3000";
const EM = String.fromCharCode(0x2014);
const jar = new Map();
let cookie = "";
let fails = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`);
  if (!cond) fails++;
};
async function call(method, path, body) {
  const headers = { Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) };
  let payload = body;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(BASE + path, { method, headers, body: payload, redirect: "manual" });
  for (const c of res.headers.getSetCookie()) {
    const [kv] = c.split(";");
    const [k, v] = kv.split("=");
    if (v) jar.set(k, kv);
    else jar.delete(k);
  }
  cookie = [...jar.values()].join("; ");
  let data = null;
  try {
    data = await res.json();
  } catch {}
  return { status: res.status, data };
}
const login = () => call("POST", "/api/admin/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });

// Auth
ok((await call("GET", "/api/admin/data")).status === 401, "data requires login");
ok((await call("POST", "/api/admin/login", { email: process.env.ADMIN_EMAIL, password: "wrong-password" })).status === 401, "wrong password rejected");
const evil = await fetch(BASE + "/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: "{}" });
ok(evil.status === 403, "cross-origin login blocked");
ok((await login()).status === 200, "login works");
const d = await call("GET", "/api/admin/data");
ok(d.status === 200 && d.data.categories.length === 11, "data loads, 11 categories seeded");
ok(d.data.reviews.length === 4 && d.data.ratings.length === 2 && d.data.peaks.length === 7, "4 reviews, 2 ratings, 7 peaks seeded");

// Settings
const home = d.data.settings.home;
ok((await call("PUT", "/api/admin/settings/home", { ...home, menuIntro: { sq: `Test ${EM} x`, en: home.menuIntro.en } })).status === 200, "settings save");
const d2 = await call("GET", "/api/admin/data");
ok(!d2.data.settings.home.menuIntro.sq.includes(EM), "em dash stripped on save");
await call("PUT", "/api/admin/settings/home", home);
ok((await call("PUT", "/api/admin/settings/nope", {})).status === 404, "unknown settings key rejected");

// Hours
ok((await call("PUT", "/api/admin/hours", d.data.hours)).status === 200, "hours save");
ok((await call("PUT", "/api/admin/hours", [{ weekday: 0, opens: "25:00", closes: "x", closed: false }])).status === 400, "bad hours rejected");
const cl = await call("POST", "/api/admin/c/closures", { date_from: "2030-01-01", date_to: "2030-01-02", note: { sq: "Festë", en: "Holiday" } });
ok(cl.status === 200, "closure added");

// Menu CRUD
const cat = d.data.categories[0].id;
ok((await call("POST", "/api/admin/c/menu_items", { category_id: cat, name: { sq: "Vetëm sq", en: "" } })).status === 400, "item needs both languages");
const a = await call("POST", "/api/admin/c/menu_items", { category_id: cat, name: { sq: "Test A", en: "Test A" } });
const b = await call("POST", "/api/admin/c/menu_items", { category_id: cat, name: { sq: "Test B", en: "Test B" } });
ok(a.status === 200 && b.status === 200, "create items");
ok((await call("PATCH", `/api/admin/c/menu_items/${a.data.id}`, { price_cents: 450, tags: ["vegan", "light"], meal_times: ["morning"], sold_out: true })).status === 200, "edit item");
ok((await call("PATCH", `/api/admin/c/menu_items/${a.data.id}`, { tags: ["bogus"] })).status === 400, "unknown tag rejected");
ok((await call("PATCH", `/api/admin/c/menu_items/${a.data.id}`, { "name; DROP TABLE x": 1 })).status === 400, "unknown column ignored");
ok((await call("PUT", "/api/admin/c/menu_items", { ids: [b.data.id, a.data.id] })).status === 200, "reorder");
let items = (await call("GET", "/api/admin/data")).data.items.filter((i) => i.category_id === cat);
ok(items[0].id === b.data.id && items[1].price_cents === 450 && items[1].sold_out, "order and edits persisted");
const del = await call("DELETE", `/api/admin/c/menu_items/${a.data.id}`);
ok(del.status === 200 && del.data.trashId, "delete goes to trash");
ok((await call("POST", `/api/admin/undo/${del.data.trashId}`)).status === 200, "undo delete");
items = (await call("GET", "/api/admin/data")).data.items;
ok(items.some((i) => i.id === a.data.id && i.price_cents === 450), "undo restored the row");
ok((await call("POST", "/api/admin/c/admins", { email: "x" })).status === 404, "non-whitelisted table rejected");

// Upload
const jpg = await sharp({ create: { width: 2600, height: 1600, channels: 3, background: "#336699" } }).jpeg().toBuffer();
const fd = new FormData();
fd.append("file", new Blob([jpg], { type: "image/jpeg" }), "x.jpg");
const up = await call("POST", "/api/admin/upload", fd);
ok(up.status === 200 && up.data.image.width === 2000 && up.data.image.url.endsWith(".webp") && !!up.data.image.avif, "upload resizes to 2000px WebP + AVIF");
const bad = new FormData();
bad.append("file", new Blob(["<svg onload=alert(1)>"], { type: "image/svg+xml" }), "x.svg");
ok((await call("POST", "/api/admin/upload", bad)).status === 415, "SVG and other files rejected");
const g = await call("POST", "/api/admin/c/gallery", { image: up.data.image, alt: { sq: "Provë", en: "Test" }, grp: "terrace" });
ok(g.status === 200, "gallery photo added");
ok((await call("POST", "/api/admin/c/gallery", { image: up.data.image, alt: { sq: "", en: "" } })).status === 400, "gallery alt required");
ok((await call("POST", "/api/admin/c/gallery", { image: { url: "https://evil.example/x.png", width: 1, height: 1 }, alt: { sq: "a", en: "a" } })).status === 400, "foreign image URL rejected");

// Events
const ev = await call("POST", "/api/admin/c/events", { starts_at: "2030-01-10T21:00", title: { sq: "Provë", en: "Test" } });
ok(ev.status === 200, "event added");

// Reservations (public)
jar.clear();
cookie = "";
const day = new Date(Date.now() + 2 * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Belgrade" });
ok((await call("POST", "/api/reserve", { name: "A", phone: "1", date: "2000-01-01", time: "99:00", guests: 0 })).status === 400, "invalid reservation rejected");
ok((await call("POST", "/api/reserve", { name: "Bot", phone: "+38349000000", date: day, time: "13:00", guests: 2, company: "spam inc" })).status === 200, "honeypot silently accepted");
const evilRes = await fetch(BASE + "/api/reserve", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: "{}" });
ok(evilRes.status === 403, "cross-origin reservation blocked");
const r = await call("POST", "/api/reserve", { name: "Test Guest", phone: "+383 49 000 000", date: day, time: "13:00", guests: 3, note: "Terrace", lang: "en" });
ok(r.status === 200, "valid reservation accepted");
await login();
const res = (await call("GET", "/api/admin/data")).data.reservations;
const mine = res.find((x) => x.name === "Test Guest");
ok(mine && mine.status === "new" && !res.some((x) => x.name === "Bot"), "reservation stored, honeypot not stored");
ok((await call("PATCH", `/api/admin/c/reservations/${mine.id}`, { status: "confirmed" })).status === 200, "confirm reservation");
ok((await call("PATCH", `/api/admin/c/reservations/${mine.id}`, { name: "hacked" })).status === 400, "reservation fields other than status locked");

// Publish + preview
ok((await call("POST", "/api/admin/publish")).status === 200, "publish");
const prev = await call("GET", "/api/admin/preview?to=/en");
ok(prev.status === 307 || prev.status === 308, "preview redirects");

// Cleanup
for (const id of [a.data.id, b.data.id]) await call("DELETE", `/api/admin/c/menu_items/${id}`);
await call("DELETE", `/api/admin/c/gallery/${g.data.id}`);
await call("DELETE", `/api/admin/c/events/${ev.data.id}`);
await call("DELETE", `/api/admin/c/closures/${cl.data.id}`);
await call("DELETE", `/api/admin/c/reservations/${mine.id}`);
await call("POST", "/api/admin/publish");
ok((await call("POST", "/api/admin/logout")).status === 200, "logout");
ok((await call("GET", "/api/admin/data")).status === 401, "session ended after logout");
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
