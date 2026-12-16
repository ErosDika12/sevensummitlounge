const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const multer = require('multer');
const sharp = require('sharp');
const { handleUpload } = require('@vercel/blob/client');
const storage = require('./storage');
const { processGalleryPhoto } = require('./gallery-media');
const { MAX_VIDEO_BYTES, VIDEO_TOO_LARGE } = require('./limits');

/**
 * How a file reaches the server.
 *
 * Vercel: a function refuses request bodies over about 4.5 MB, so the Admin sends the file straight
 *   to the PRIVATE Blob store with a short-lived token from POST /api/admin/blob-upload, then calls
 *   the normal route with { upload: { key, type }, ...fields }.
 * Local: the normal route receives the file itself (multipart form).
 *
 * Either way the routes see the same thing: `req.file` with a verified file. Names are always
 * random and never depend on the name of the uploaded file.
 */
const KINDS = {
  image: {
    folder: 'incoming',
    maxBytes: 12 * 1024 * 1024,
    mime: /^image\/(jpeg|png|webp|gif)$/,
    types: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    label: 'Vetëm foto (JPG, PNG, WebP, GIF).'
  },
  video: {
    folder: 'video-sources',
    maxBytes: MAX_VIDEO_BYTES,
    mime: /^video\/(mp4|webm|quicktime|x-msvideo)$/,
    types: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
    label: 'Vetëm video (MP4, WebM, MOV).'
  }
};
const THUMB_MAX_BYTES = 4 * 1024 * 1024;
const UPLOAD_KEY = /^(incoming|video-sources)\/\d{13}-[0-9a-f]{16}\.tmp$/;

// --- Magic-byte verification (defense in depth beyond the client-reported MIME type, which is
// trivially spoofable). If the real bytes don't match any allowed signature, the upload is rejected
// before it is ever referenced by the database. SVG is never accepted: it has no entry below.
const IMAGE_SIGNATURES = [
  { ext: 'jpg', match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: 'png',
    match: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  },
  {
    ext: 'webp',
    match: (b) => b.length >= 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'
  },
  {
    ext: 'gif',
    match: (b) => b.length >= 6 && (b.subarray(0, 6).toString('latin1') === 'GIF87a' || b.subarray(0, 6).toString('latin1') === 'GIF89a')
  }
];

const VIDEO_SIGNATURES = [
  // MP4 / MOV / QuickTime: an ftyp box starting at byte 4.
  { ext: 'mp4', match: (b) => b.length >= 12 && b.subarray(4, 8).toString('latin1') === 'ftyp' },
  // WebM / Matroska: EBML header.
  { ext: 'webm', match: (b) => b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 },
  // AVI: RIFF....AVI
  {
    ext: 'avi',
    match: (b) => b.length >= 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 11).toString('latin1') === 'AVI'
  }
];

const detectSignature = (buf, kind) => (kind === 'video' ? VIDEO_SIGNATURES : IMAGE_SIGNATURES).find((s) => s.match(buf))?.ext || null;

async function readHead(file) {
  const handle = await fsp.open(file);
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(32), 0, 32, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

/** A temporary folder that lives as long as the request. */
async function requestTempDir(res) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'upload-'));
  res.once('close', () => fsp.rm(dir, { recursive: true, force: true }).catch(() => {}));
  return dir;
}

/** The file was sent to the private store: check it and, for a photo, bring it here. */
async function receiveFromBlob(req, res, kind) {
  const { key, type } = req.body?.upload || {};
  if (!key) return; // the route answers "nothing was uploaded"
  const spec = KINDS[kind];
  if (!UPLOAD_KEY.test(String(key)) || !key.startsWith(`${spec.folder}/`)) throw new Error('Ngarkim i pavlefshëm.');
  const reject = async () => {
    await storage.removePrivate(key);
    throw new Error(spec.label);
  };
  if (!spec.mime.test(String(type))) await reject();

  if (kind === 'video') {
    // The queue reads the source from the private store, so only its first bytes are needed now.
    const head = await storage.readPrivateHead(key, 32);
    if (!head) throw new Error('Skedari i ngarkuar nuk u gjet. Provoni përsëri.');
    if (!detectSignature(head, kind)) await reject();
    req.file = { filename: path.basename(key) };
    return;
  }
  const dir = await requestTempDir(res);
  const tmp = path.join(dir, path.basename(key));
  if (!(await storage.readPrivate(key, tmp))) throw new Error('Skedari i ngarkuar nuk u gjet. Provoni përsëri.');
  await storage.removePrivate(key);
  const ext = detectSignature(await readHead(tmp), kind);
  if (!ext) throw new Error(spec.label);
  const filename = path.basename(key).replace(/\.tmp$/, `.${ext}`);
  req.file = { filename, path: path.join(dir, filename) };
  await fsp.rename(tmp, req.file.path);
}

/** The file came with the request (local development). */
async function receiveFromForm(req, res, field, kind, maxBytes) {
  const spec = KINDS[kind];
  const dir = await requestTempDir(res);
  const upload = multer({
    storage: multer.diskStorage({ destination: dir, filename: (_req, _file, cb) => cb(null, storage.randomName('tmp')) }),
    // busboy flags a file as too large once it REACHES fileSize, hence + 1: exactly the limit passes.
    limits: { fileSize: maxBytes + 1, files: 1 },
    fileFilter: (_req, file, cb) => (spec.mime.test(file.mimetype) ? cb(null, true) : cb(new Error(spec.label)))
  }).single(field);
  await new Promise((resolve, reject) => upload(req, res, (err) => (err ? reject(err) : resolve())));
  if (!req.file) return;
  const ext = detectSignature(await readHead(req.file.path), kind);
  if (!ext) {
    req.file = undefined;
    throw new Error(spec.label);
  }
  const filename = req.file.filename.replace(/\.tmp$/, `.${ext}`);
  if (kind === 'video') {
    await storage.putPrivate(`video-sources/${filename}`, req.file.path);
    req.file = { filename };
    return;
  }
  const finalPath = path.join(dir, filename);
  await fsp.rename(req.file.path, finalPath);
  req.file = { filename, path: finalPath };
}

function receive(field, kind, maxBytes = KINDS[kind].maxBytes) {
  return async (req, res, next) => {
    try {
      if (storage.usesBlob) await receiveFromBlob(req, res, kind);
      else await receiveFromForm(req, res, field, kind, maxBytes);
    } catch (err) {
      if (err.code === 'LIMIT_FILE_SIZE' && kind === 'video') return res.status(413).json(VIDEO_TOO_LARGE);
      return res.status(400).json({ error: err.message || 'Gabim në ngarkim.' });
    }
    next();
  };
}

/**
 * Gives a signed-in admin a token to send ONE file of an allowed type and size straight to the
 * private store. Nothing becomes public here: the normal upload route verifies the file first.
 */
async function blobUploadToken(req, res) {
  if (!storage.usesBlob) return res.status(404).json({ error: 'Nuk përdoret këtu.' });
  if (req.body?.type !== 'blob.generate-client-token') return res.status(400).json({ error: 'Kërkesë e pavlefshme.' });
  const result = await handleUpload({
    request: req,
    body: req.body,
    token: storage.privateToken,
    onBeforeGenerateToken: async (key) => {
      if (!UPLOAD_KEY.test(key)) throw new Error('Ngarkim i pavlefshëm.');
      const spec = key.startsWith('video-sources/') ? KINDS.video : KINDS.image;
      return { allowedContentTypes: spec.types, maximumSizeInBytes: spec.maxBytes, addRandomSuffix: false, allowOverwrite: false };
    }
  });
  res.json(result);
}

/**
 * Runs an uploaded photo through the crop/size pipeline and stores the result: three public WebP
 * sizes under /uploads/<folder> and the untouched original in the private store. Nothing in the
 * database changes here. Returns { ok: true, variants (URLs), baseName, orientation, width, height }
 * or { ok: false, status, error, error_en }.
 */
async function storePhoto(file, { folder, format, crop }) {
  const baseName = path.basename(file.filename, path.extname(file.filename));
  return storage.withTempDir(async (work) => {
    let result;
    try {
      result = await processGalleryPhoto({
        srcPath: file.path,
        outDir: path.join(work, 'out'),
        originalsDir: path.join(work, 'originals'),
        baseName,
        format,
        cropRaw: crop
      });
      if (!result.ok) return result;
      const variants = {};
      for (const [size, name] of Object.entries(result.variants)) {
        variants[size] = toUrl(name, folder);
        await storage.putPublic(variants[size], path.join(work, 'out', name));
      }
      await storage.putPrivate(`originals/${file.filename}`, path.join(work, 'originals', file.filename));
      return { ...result, variants, baseName };
    } catch (err) {
      console.error('[photo]', err.message);
      return { ok: false, status: 500, error: 'Fotoja nuk u përpunua. Provoni një foto tjetër.', error_en: 'The photo could not be processed. Please try another.' };
    }
  });
}

/**
 * A video's own cover photo: EXIF orientation applied, metadata dropped, longest edge at most
 * 2000 px, always JPEG. Returns its URL.
 */
async function storeVideoThumb(file) {
  const name = `${path.basename(file.filename, path.extname(file.filename))}.jpg`;
  const url = toUrl(name, 'videos/thumbs');
  await storage.withTempDir(async (work) => {
    const out = path.join(work, name);
    try {
      await sharp(file.path)
        .rotate()
        .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82, mozjpeg: true })
        .toFile(out);
    } catch {
      throw Object.assign(new Error('Fotoja nuk u përpunua. Provoni një foto tjetër.'), { status: 400 });
    }
    await storage.putPublic(url, out);
  });
  return url;
}

const toUrl = (filename, folder) => `/uploads/${folder}/${filename}`;

module.exports = {
  receiveImage: receive('image', 'image'),
  receiveVideoThumb: receive('thumb', 'image', THUMB_MAX_BYTES),
  receiveVideo: receive('video', 'video'),
  blobUploadToken,
  storePhoto,
  storeVideoThumb,
  toUrl
};
