// Removes the files behind a deleted gallery photo or video.
//
// Safety rules:
// - Only public files under /uploads and private originals are ever deleted.
// - A file is kept if any remaining row still points at it: menu items reuse
//   gallery photos, and two rows can share a thumbnail.

const path = require('path');
const db = require('./db');
const storage = require('./storage');

const variantUrls = (raw) => {
  try {
    return raw ? Object.values(JSON.parse(raw)) : [];
  } catch {
    return []; // malformed
  }
};

/** Every /uploads URL still referenced anywhere in the database. */
async function referencedUrls() {
  const urls = new Set();
  const add = (u) => {
    if (typeof u === 'string' && u.startsWith('/uploads/')) urls.add(u);
  };
  for (const r of await db.prepare('SELECT image, thumb, variants FROM gallery').all()) {
    [r.image, r.thumb, ...variantUrls(r.variants)].forEach(add);
  }
  for (const r of await db.prepare('SELECT src, thumb FROM videos').all()) {
    [r.src, r.thumb].forEach(add);
  }
  for (const r of await db.prepare('SELECT image, variants FROM items').all()) {
    [r.image, ...variantUrls(r.variants)].forEach(add);
  }
  for (const r of await db.prepare('SELECT key, value FROM settings').all()) {
    add(r.value);
    // The Rreth nesh timeline is stored as JSON: every photo it uses counts as referenced, so a
    // Gallery photo shown in the timeline is never removed with its Gallery row.
    if (r.key === 'about_timeline' && r.value) {
      try {
        for (const m of JSON.parse(r.value)) {
          add(m?.image);
          add(m?.thumb);
          if (m?.variants && typeof m.variants === 'object') Object.values(m.variants).forEach(add);
        }
      } catch {
        /* ignore malformed */
      }
    }
  }
  return urls;
}

/**
 * Call AFTER the row has been deleted. `urls` are the row's own media URLs;
 * `originalBase` is the upload's base name (for the private original).
 * Never throws: a file left behind must not turn a finished delete into an error.
 */
async function removeUnreferencedFiles(urls, originalBase) {
  const removed = [];
  try {
    const still = await referencedUrls();
    for (const u of new Set(urls.filter(Boolean))) {
      if (still.has(u) || !storage.publicKey(u)) continue;
      await storage.removePublic(u);
      removed.push(u);
    }
    // The private original shares the derivatives' base name (e.g. 1712-ab12.jpg).
    if (originalBase && /^[\w-]+$/.test(originalBase)) {
      for (const f of await storage.listPrivate('originals/')) {
        if (path.parse(f.key).name !== originalBase) continue;
        await storage.removePrivate(f.key);
        removed.push(f.key);
      }
    }
  } catch (err) {
    console.error('[media-cleanup]', err.message);
  }
  return removed;
}

/** Media URLs and original base name for one gallery row. */
function galleryRowMedia(row) {
  const variants = variantUrls(row.variants);
  const m = variants.map((u) => /\/([\w-]+)-small\.webp$/.exec(u)).find(Boolean);
  return { urls: [row.image, row.thumb, ...variants], base: m ? m[1] : null };
}

module.exports = { removeUnreferencedFiles, galleryRowMedia };
