// Makes the favicon set and the share image from the two logo files. Run again after replacing
// frontend/public/icon.svg or frontend/src/assets/logo.svg with the owners' original files:
//   node scripts/make-icons.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';

process.chdir(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replaceAll('%20', ' '));
const sharp = createRequire(new URL('../backend/package.json', import.meta.url))('sharp');
const NAVY = '#0E2A47';
const icon = fs.readFileSync('frontend/public/icon.svg');
const logo = fs.readFileSync('frontend/src/assets/logo.svg');
const out = (name, data) => fs.writeFileSync(`frontend/public/${name}`, data);
const png = (svg, size) => sharp(svg, { density: 600 }).resize(size, size).png().toBuffer();

out('apple-touch-icon.png', await sharp(await png(icon, 180)).flatten({ background: NAVY }).png().toBuffer());
out('icon-192.png', await png(icon, 192));
out('icon-512.png', await png(icon, 512));
// Shown when a link to the website is shared (1200 x 630): the logo on navy, no photo yet.
out('share.png', await sharp({ create: { width: 1200, height: 630, channels: 3, background: NAVY } })
  .composite([{ input: await png(logo, 500) }]).png({ palette: true }).toBuffer());

// favicon.ico with 16, 32 and 48 px PNG entries
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(icon, s)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + i * 16;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
out('favicon.ico', Buffer.concat([header, ...images]));
