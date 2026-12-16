/**
 * Where uploaded files live.
 *
 * Public files (photos, optimized videos, posters) are addressed everywhere, database included, as
 * /uploads/<folder>/<name>. Private files (original photos, raw videos, backups) are addressed by a
 * plain key such as originals/<name> and are never served.
 *
 *   Vercel: two Blob stores, one public (BLOB_READ_WRITE_TOKEN) and one private
 *           (PRIVATE_BLOB_READ_WRITE_TOKEN).
 *   Local:  folders inside DATA_DIR. Same functions, same paths.
 */
const fs = require('fs');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const blob = require('@vercel/blob');
const { dataDir, isProduction } = require('./env');

const publicToken = process.env.BLOB_READ_WRITE_TOKEN;
const privateToken = process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
const usesBlob = Boolean(publicToken && privateToken);
if (isProduction && !usesBlob) {
  throw new Error('FATAL: BLOB_READ_WRITE_TOKEN and PRIVATE_BLOB_READ_WRITE_TOKEN are required in production.');
}

const CONTENT_TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', mp4: 'video/mp4', json: 'application/json' };
const contentType = (name) => CONTENT_TYPES[path.extname(name).slice(1).toLowerCase()] || 'application/octet-stream';

/** Address of the public store; the token carries the store id. */
const publicBase = usesBlob ? `https://${publicToken.split('_')[3].toLowerCase()}.public.blob.vercel-storage.com` : '';

/** Only /uploads/<folders>/<file> with plain names; anything else is not one of our files. */
function publicKey(url) {
  const m = /^\/(uploads\/(?:[\w-]+\/)+[\w-][\w.-]*)$/.exec(String(url || ''));
  return m && !m[1].includes('..') ? m[1] : null;
}
function privateKey(key) {
  if (!/^(?:[\w-]+\/)+[\w-][\w.-]*$/.test(String(key)) || String(key).includes('..')) throw new Error('invalid private file name');
  return key;
}

/** A fresh folder in the system temp directory, removed when the work is done. */
async function withTempDir(fn) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'upload-'));
  try {
    return await fn(dir);
  } finally {
    await fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
const randomName = (ext) => `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${ext}`;

async function notFoundIs(fallback, work) {
  try {
    return await work();
  } catch (err) {
    if (err instanceof blob.BlobNotFoundError) return fallback;
    throw err;
  }
}

async function listBlobs(prefix, token) {
  const out = [];
  let cursor;
  do {
    const page = await blob.list({ prefix, cursor, token });
    out.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

const putFile = (key, file, access, token) =>
  blob.put(key, fs.createReadStream(file), {
    access,
    token,
    contentType: contentType(key),
    addRandomSuffix: false,
    multipart: fs.statSync(file).size > 20 * 1024 * 1024
  });

const blobDriver = {
  putPublic: (url, file) => putFile(publicKey(url), file, 'public', publicToken),
  publicExists: (url) => notFoundIs(false, async () => Boolean(await blob.head(publicKey(url), { token: publicToken }))),
  removePublic: (url) => blob.del(publicKey(url), { token: publicToken }),
  listPublic: async (prefix) => (await listBlobs(prefix.slice(1), publicToken)).map((b) => ({ url: `/${b.pathname}`, at: new Date(b.uploadedAt).getTime() })),

  putPrivate: (key, file) => putFile(privateKey(key), file, 'private', privateToken),
  privateExists: (key) => notFoundIs(false, async () => Boolean(await blob.head(privateKey(key), { token: privateToken }))),
  removePrivate: (key) => blob.del(privateKey(key), { token: privateToken }),
  listPrivate: async (prefix) => (await listBlobs(prefix, privateToken)).map((b) => ({ key: b.pathname, at: new Date(b.uploadedAt).getTime(), size: b.size })),
  /** Downloads a private file; false when it does not exist. */
  async readPrivate(key, dest) {
    const file = await blob.get(privateKey(key), { access: 'private', token: privateToken, useCache: false });
    if (!file || file.statusCode !== 200) return false;
    await pipeline(Readable.fromWeb(file.stream), fs.createWriteStream(dest));
    return true;
  },
  /** The first bytes only; null when the file does not exist. */
  async readPrivateHead(key, bytes) {
    const file = await blob.get(privateKey(key), { access: 'private', token: privateToken, useCache: false });
    if (!file || file.statusCode !== 200) return null;
    const chunks = [];
    let size = 0;
    for await (const chunk of Readable.fromWeb(file.stream)) {
      chunks.push(chunk);
      size += chunk.length;
      if (size >= bytes) break; // leaving the loop cancels the download
    }
    return Buffer.concat(chunks).subarray(0, bytes);
  }
};

const publicPath = (url) => path.join(dataDir(), publicKey(url));
const privatePath = (key) => path.join(dataDir(), privateKey(key));
async function copyInto(dest, file) {
  await fsp.mkdir(path.dirname(dest), { recursive: true });
  await fsp.copyFile(file, dest);
}
async function listDir(prefix) {
  const dir = path.join(dataDir(), prefix);
  const names = await fsp.readdir(dir).catch(() => []);
  const files = await Promise.all(names.map(async (name) => ({ name, stat: await fsp.stat(path.join(dir, name)).catch(() => null) })));
  return files.filter((f) => f.stat?.isFile()).map((f) => ({ key: `${prefix}${f.name}`, at: f.stat.mtimeMs, size: f.stat.size }));
}
const diskDriver = {
  putPublic: (url, file) => copyInto(publicPath(url), file),
  publicExists: async (url) => fs.existsSync(publicPath(url)),
  removePublic: (url) => fsp.rm(publicPath(url), { force: true }),
  listPublic: async (prefix) => (await listDir(prefix.slice(1))).map((f) => ({ url: `/${f.key}`, at: f.at })),
  putPrivate: (key, file) => copyInto(privatePath(key), file),
  privateExists: async (key) => fs.existsSync(privatePath(key)),
  removePrivate: (key) => fsp.rm(privatePath(key), { force: true }),
  listPrivate: listDir,
  async readPrivate(key, dest) {
    if (!fs.existsSync(privatePath(key))) return false;
    await fsp.copyFile(privatePath(key), dest);
    return true;
  },
  async readPrivateHead(key, bytes) {
    const file = await fsp.open(privatePath(key)).catch(() => null);
    if (!file) return null;
    try {
      const { buffer, bytesRead } = await file.read(Buffer.alloc(bytes), 0, bytes, 0);
      return buffer.subarray(0, bytesRead);
    } finally {
      await file.close();
    }
  }
};

module.exports = { ...(usesBlob ? blobDriver : diskDriver), usesBlob, publicBase, publicKey, privateToken, withTempDir, randomName };
