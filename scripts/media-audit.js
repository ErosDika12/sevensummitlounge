/**
 * Every photo and video address the website hands out must answer 200 with the right type.
 * Usage: node scripts/media-audit.js [baseUrl]   (MEDIA_BASE = public Blob address, if used)
 */
const BASE = process.argv[2] || 'http://localhost:4000';
const MEDIA = process.env.MEDIA_BASE || BASE;

async function main() {
  const get = (p) => fetch(`${BASE}${p}`).then((r) => r.json());
  const [settings, menu, media] = await Promise.all([get('/api/settings'), get('/api/menu'), get('/api/media')]);
  const urls = new Set();
  // Collects every /uploads/ address found anywhere in the answers, sizes included.
  JSON.stringify([settings, menu, media]).replace(/\/uploads\/[\w./-]+/g, (u) => urls.add(u));
  const broken = [];
  for (const url of urls) {
    const res = await fetch(`${MEDIA}${url}`, { method: 'HEAD' });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !/^(image|video)\//.test(type)) broken.push({ url, status: res.status, type });
  }
  console.log(JSON.stringify({ checked: urls.size, broken }, null, 2));
  if (broken.length) process.exit(1);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
