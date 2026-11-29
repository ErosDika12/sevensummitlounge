/**
 * Turn real photos and clips into web versions. Run: npm run media
 *
 * 1. Drop files in assets/photos/raw (jpg, jpeg, png, heic, webp) and assets/video (mp4, mov).
 * 2. Name each file after the slot it belongs to: hero-*, terrace-*, interior-*, food-*,
 *    drinks-*, evenings-*, story-*, team-*  (e.g. terrace-sunset.jpg, food-risotto.jpg).
 * 3. Optional alt text: assets/photos/captions.json  { "terrace-sunset.jpg": { "sq": "...", "en": "..." } }
 *
 * Originals are copied untouched to public/media/originals/. Web versions are only
 * resized down, lightly normalised and sharpened: never upscaled, never altered in content.
 * Writes lib/media-manifest.json, which the site reads at build time.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW = path.join(ROOT, "assets/photos/raw");
const VID = path.join(ROOT, "assets/video");
const ORIG = path.join(ROOT, "public/media/originals");
const WEB = path.join(ROOT, "public/media/web");
const MANIFEST = path.join(ROOT, "lib/media-manifest.json");
const SLOTS = ["hero", "terrace", "interior", "food", "drinks", "evenings", "story", "team"];
const WIDTHS = [640, 1280, 2000];

for (const d of [ORIG, WEB]) fs.mkdirSync(d, { recursive: true });
const list = (dir, re) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => re.test(f)).sort() : []);
const slotOf = (f) => SLOTS.find((s) => f.toLowerCase().startsWith(s)) ?? null;
const slug = (f) => path.parse(f).name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const captions = (() => {
  const p = path.join(ROOT, "assets/photos/captions.json");
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : {};
})();

const photos = [];
const skipped = [];
for (const f of list(RAW, /\.(jpe?g|png|webp|heic|heif|tiff?)$/i)) {
  const slot = slotOf(f);
  if (!slot) {
    skipped.push(f);
    continue;
  }
  const src = path.join(RAW, f);
  fs.copyFileSync(src, path.join(ORIG, f));
  const base = sharp(src).rotate(); // apply EXIF orientation
  const meta = await base.metadata();
  const upright = (meta.orientation ?? 1) >= 5;
  const W = upright ? meta.height : meta.width;
  const H = upright ? meta.width : meta.height;
  const name = slug(f);
  const widths = WIDTHS.filter((w) => w < W).concat(W > 2000 ? [] : [W]).filter((w, i, a) => a.indexOf(w) === i);
  for (const w of widths) {
    const pipe = sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).normalise({ lower: 1, upper: 99 }).sharpen({ sigma: 0.6 });
    await pipe.clone().webp({ quality: 78 }).toFile(path.join(WEB, `${name}-${w}.webp`));
    await pipe.clone().avif({ quality: 52 }).toFile(path.join(WEB, `${name}-${w}.avif`));
  }
  const blur = await sharp(src).rotate().resize(16).webp({ quality: 40 }).toBuffer();
  photos.push({
    file: f,
    slot,
    src: `/media/web/${name}`,
    widths,
    width: W,
    height: H,
    blur: `data:image/webp;base64,${blur.toString("base64")}`,
    alt: captions[f] ?? { sq: "", en: "" },
  });
  console.log(`photo  ${f} -> ${slot} (${widths.join(", ")} px)`);
}

const videos = [];
const ffmpeg = (await import("ffmpeg-static")).default;
for (const f of list(VID, /\.(mp4|mov|m4v|webm)$/i)) {
  const src = path.join(VID, f);
  const name = slug(f);
  fs.copyFileSync(src, path.join(ORIG, f));
  const out = (ext) => path.join(WEB, `${name}.${ext}`);
  // Muted, 1280 wide, max 8 s, small enough for a hero loop (target under 3 MB).
  execFileSync(ffmpeg, ["-y", "-i", src, "-t", "8", "-an", "-vf", "scale=1280:-2", "-c:v", "libx264", "-crf", "28", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out("mp4")], { stdio: "ignore" });
  execFileSync(ffmpeg, ["-y", "-i", src, "-t", "8", "-an", "-vf", "scale=1280:-2", "-c:v", "libvpx-vp9", "-crf", "38", "-b:v", "0", out("webm")], { stdio: "ignore" });
  execFileSync(ffmpeg, ["-y", "-i", src, "-frames:v", "1", "-vf", "scale=2000:-2", out("poster.jpg")], { stdio: "ignore" });
  await sharp(out("poster.jpg")).webp({ quality: 78 }).toFile(out("poster.webp"));
  const mb = (p) => (fs.statSync(p).size / 1e6).toFixed(2);
  videos.push({ file: f, slot: slotOf(f) ?? "hero", mp4: `/media/web/${name}.mp4`, webm: `/media/web/${name}.webm`, poster: `/media/web/${name}.poster.webp` });
  console.log(`video  ${f} -> mp4 ${mb(out("mp4"))} MB, webm ${mb(out("webm"))} MB`);
}

fs.writeFileSync(MANIFEST, JSON.stringify({ photos, videos }, null, 2) + "\n");
console.log(`\n${photos.length} photos, ${videos.length} videos -> lib/media-manifest.json`);
if (skipped.length) console.log(`Skipped (name must start with ${SLOTS.join(", ")}): ${skipped.join(", ")}`);
