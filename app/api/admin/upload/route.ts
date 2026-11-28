import sharp from "sharp";
import { adminRoute, json } from "@/lib/api";
import { store } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE = 4 * 1024 * 1024; // the admin resizes on the phone first, so this is generous
const MAX_VIDEO = 3 * 1024 * 1024; // master prompt: hero loop under 3 MB

function sniff(b: Buffer): "jpg" | "png" | "webp" | "mp4" | "webm" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  if (b.subarray(4, 8).toString() === "ftyp") return "mp4";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "webm";
  return null;
}

/**
 * Images: verified by magic bytes (never trusts the filename or MIME type),
 * auto-rotated, EXIF stripped, max 2000 px, saved as WebP and AVIF.
 * Videos: MP4 or WebM, under 3 MB, stored as uploaded.
 */
export const POST = adminRoute(async (req) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "No file" }, 400);
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buf);

  if (kind === "mp4" || kind === "webm") {
    if (buf.length > MAX_VIDEO) return json({ error: "Video must be under 3 MB." }, 413);
    const url = await store(buf, kind, `video/${kind}`);
    return json({ url, kind });
  }
  if (!kind) return json({ error: "Only JPG, PNG or WebP photos, or MP4/WebM videos." }, 415);
  if (buf.length > MAX_IMAGE) return json({ error: "Photo is too large. Try a smaller one." }, 413);

  const base = sharp(buf, { failOn: "error" }).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true });
  const webp = await base.clone().webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const avif = await base.clone().avif({ quality: 55 }).toBuffer();
  const url = await store(webp.data, "webp", "image/webp");
  const avifUrl = await store(avif, "avif", "image/avif");
  return json({ image: { url, avif: avifUrl, width: webp.info.width, height: webp.info.height } });
});
