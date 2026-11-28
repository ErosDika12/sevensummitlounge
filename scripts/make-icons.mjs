// Generates the favicon set from the interim logo mark. Re-run after replacing icon.svg with the real vector logo.
import fs from "node:fs";
import sharp from "sharp";

const svg = fs.readFileSync("public/icon.svg");
const png = (size) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer();

await fs.promises.writeFile("public/apple-touch-icon.png", await sharp(svg, { density: 384 }).resize(180, 180).flatten({ background: "#0E2A47" }).png().toBuffer());
await fs.promises.writeFile("public/icon-192.png", await png(192));
await fs.promises.writeFile("public/icon-512.png", await png(512));
await fs.promises.writeFile("public/icon-maskable-512.png",
  await sharp({ create: { width: 512, height: 512, channels: 4, background: "#0E2A47" } })
    .composite([{ input: await sharp(svg, { density: 384 }).resize(400, 400).png().toBuffer(), gravity: "center" }]).png().toBuffer());

// favicon.ico with 16, 32 and 48 px PNG entries
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(png));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + i * 16;
  header.writeUInt8(s, e); header.writeUInt8(s, e + 1); header.writeUInt8(0, e + 2); header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8); header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
await fs.promises.writeFile("public/favicon.ico", Buffer.concat([header, ...images]));
