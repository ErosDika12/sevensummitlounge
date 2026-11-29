// Usage: node scripts/make-topo.mjs public/topo-rugova.svg  (needs: npm i -D d3-contour)
// Source: OpenTopoData EU-DEM 25 m, area 42.615-42.725 N, 20.10-20.33 E (Peja and the Rugova Gorge).
// Real terrain: EU-DEM 25 m elevations for Peja and the Rugova Gorge, turned into contour lines.
import fs from "node:fs";
import { contours } from "d3-contour";
const W = 50, H = 32;
const lat0 = 42.725, lat1 = 42.615, lng0 = 20.10, lng1 = 20.33; // north to south, west to east
const pts = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) pts.push([lat0 + (lat1 - lat0) * (y / (H - 1)), lng0 + (lng1 - lng0) * (x / (W - 1))]);
let elev = [];
if (fs.existsSync("scripts/topo-elev.json")) elev = JSON.parse(fs.readFileSync("scripts/topo-elev.json"));
else {
  for (let i = 0; i < pts.length; i += 100) {
    const q = pts.slice(i, i + 100).map(([a, b]) => `${a.toFixed(5)},${b.toFixed(5)}`).join("|");
    const r = await (await fetch(`https://api.opentopodata.org/v1/eudem25m?locations=${encodeURIComponent(q)}`)).json();
    if (r.status !== "OK") throw new Error(JSON.stringify(r));
    elev.push(...r.results.map((x) => x.elevation ?? 500));
    await new Promise((res) => setTimeout(res, 1200));
  }
  fs.writeFileSync("scripts/topo-elev.json", JSON.stringify(elev));
}
console.log("min", Math.min(...elev), "max", Math.max(...elev));
// Bilinear upsample 4x (smoother lines from the same real data).
const K = 3, W2 = (W - 1) * K + 1, H2 = (H - 1) * K + 1, up = new Array(W2 * H2);
for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
  const fx = x / K, fy = y / K, x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(x0 + 1, W - 1), y1 = Math.min(y0 + 1, H - 1), tx = fx - x0, ty = fy - y0;
  const e = (a, b) => elev[b * W + a];
  up[y * W2 + x] = (e(x0, y0) * (1 - tx) + e(x1, y0) * tx) * (1 - ty) + (e(x0, y1) * (1 - tx) + e(x1, y1) * tx) * ty;
}
const thresholds = [];
for (let t = 600; t <= 2400; t += 100) thresholds.push(t);
const cs = contours().size([W2, H2]).smooth(true).thresholds(thresholds)(up);
const sx = 1600 / (W2 - 1), sy = 1000 / (H2 - 1);
const fmt = (n) => Math.round(n);
// Drop points closer than 9 px to the last kept one.
const thin = (ring) => { const out = [ring[0]]; for (const p of ring) { const q = out[out.length - 1]; if (Math.hypot((p[0] - q[0]) * sx, (p[1] - q[1]) * sy) > 9) out.push(p); } return out.length > 2 ? out : ring; };
let paths = "";
for (const c of cs) {
  const d = c.coordinates.flatMap((poly) => poly.map((ring) => "M" + thin(ring).map(([x, y]) => `${fmt(x * sx)} ${fmt(y * sy)}`).join("L") + "Z")).join("");
  if (d) paths += `<path d="${d}" stroke-width="${c.value % 500 === 0 ? 1.4 : 0.8}"/>`;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#F5F2EC" stroke-linejoin="round">${paths}</g></svg>`;
fs.writeFileSync(process.argv[2], svg);
console.log("bytes", svg.length, "levels", cs.filter((c) => c.coordinates.length).length);
