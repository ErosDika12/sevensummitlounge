/**
 * Video optimization with the ffmpeg binary from `ffmpeg-static`.
 *
 * Every call uses child_process.spawn() with an argument ARRAY and shell: false, so no file name
 * or user value is ever interpreted by a shell. Output is only trusted after it has been probed
 * and checked (codec, pixel format, size, frame rate, audio, faststart): an exit code of 0 alone
 * is never enough.
 */
const fs = require('fs');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');
const { isVercel } = require('./env');

const MAX_EDGE = 1280;
const MAX_FPS = 30;
const STDERR_LIMIT = 64 * 1024; // keep only the last 64 KB of ffmpeg's log
const DEFAULT_TIMEOUT_MS = Number(process.env.VIDEO_JOB_TIMEOUT_MS) || (isVercel ? 240 * 1000 : 30 * 60 * 1000);

// Longest edge at most 1280 px, never upscaled, aspect ratio kept. This is the requested expression
// with one addition: trunc(x/2)*2 keeps the fixed side even (an odd width such as 641 px would make
// libx264 + yuv420p fail); the other side is -2, which ffmpeg already rounds to an even number.
const SCALE_FILTER =
  "scale='if(gt(iw,ih),trunc(min(1280,iw)/2)*2,-2)':'if(gt(iw,ih),-2,trunc(min(1280,ih)/2)*2)'";

// HDR (PQ or HLG, e.g. iPhone footage) → SDR BT.709. Converting the pixel format alone would give
// washed-out colours, so the picture is tone-mapped first.
const HDR_TO_SDR =
  'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv';

class VideoError extends Error {
  constructor(message, publicMessage) {
    super(message);
    // Shown in the Admin: short, no file paths or ffmpeg internals.
    this.publicMessage = publicMessage || 'Videoja nuk mund të përpunohej. Provoni një skedar tjetër.';
  }
}

function ffmpegAvailable() {
  return Boolean(ffmpegPath) && fs.existsSync(ffmpegPath);
}

/**
 * Runs ffmpeg with an argument array. Resolves { code, stderr }; rejects only if the process could
 * not start or ran past the timeout (then it is killed). `onSpawn` receives the child so a caller
 * can cancel it.
 */
function runFfmpeg(args, { timeoutMs = DEFAULT_TIMEOUT_MS, onSpawn } = {}) {
  return new Promise((resolve, reject) => {
    if (!ffmpegAvailable()) return reject(new VideoError('ffmpeg binary missing', 'Përpunuesi i videos mungon në server.'));
    let stderr = '';
    let timedOut = false;
    const child = spawn(ffmpegPath, args, { shell: false, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    if (onSpawn) onSpawn(child);
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
      if (stderr.length > STDERR_LIMIT) stderr = stderr.slice(-STDERR_LIMIT);
    });
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(new VideoError(`ffmpeg failed to start: ${err.message}`, 'Përpunuesi i videos nuk u nis.'));
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (timedOut) return reject(new VideoError('ffmpeg timed out', 'Përpunimi zgjati shumë dhe u ndal.'));
      resolve({ code, signal, stderr });
    });
  });
}

/** Reads stream information from `ffmpeg -i file` (ffmpeg-static ships no ffprobe). */
async function probe(file, opts = {}) {
  const { stderr } = await runFfmpeg(['-hide_banner', '-nostdin', '-i', file], { timeoutMs: 60 * 1000, ...opts });
  return parseProbe(stderr);
}

function parseProbe(text) {
  const info = { duration: 0, video: null, audio: null, rotation: 0 };
  const d = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(text);
  if (d) info.duration = Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]);
  for (const line of text.split(/\r?\n/)) {
    const m = /Stream #\d+:\d+.*?: (Video|Audio): (.*)$/.exec(line);
    if (!m) continue;
    if (m[1] === 'Video' && !info.video && !/attached pic/.test(line)) {
      const body = m[2];
      const size = /, (\d{2,5})x(\d{2,5})[\s,]/.exec(`${body} `);
      const pix = /^\w+.*?, (\w+)(\(([^)]*)\))?,/.exec(body);
      const fps = /([\d.]+) fps/.exec(body);
      info.video = {
        codec: body.split(/[\s,]/)[0],
        pixFmt: pix ? pix[1] : '',
        color: pix && pix[3] ? pix[3] : '',
        width: size ? Number(size[1]) : 0,
        height: size ? Number(size[2]) : 0,
        fps: fps ? Number(fps[1]) : 0
      };
    } else if (m[1] === 'Audio' && !info.audio) {
      const br = /(\d+) kb\/s/.exec(m[2]);
      info.audio = { codec: m[2].split(/[\s,]/)[0], kbps: br ? Number(br[1]) : 0 };
    }
  }
  const rot = /rotation of (-?[\d.]+) degrees/.exec(text);
  if (rot) info.rotation = Number(rot[1]);
  return info;
}

/** PQ (smpte2084) or HLG (arib-std-b67) transfer: needs tone mapping to look right in SDR. */
function isHdr(info) {
  return /smpte2084|arib-std-b67/.test(info.video?.color || '');
}

/** Width/height as displayed, after the rotation stored by phones is applied. */
function displaySize(info) {
  const { width, height } = info.video;
  return Math.abs(Math.round(info.rotation)) % 180 === 90 ? { width: height, height: width } : { width, height };
}

function buildEncodeArgs(input, output, { hdr = false } = {}) {
  const vf = hdr ? `${SCALE_FILTER},${HDR_TO_SDR},format=yuv420p` : `${SCALE_FILTER},format=yuv420p`;
  return [
    '-hide_banner', '-nostdin',
    '-i', input,
    '-map', '0:v:0',
    '-map', '0:a:0?',
    '-vf', vf,
    '-c:v', 'libx264',
    '-crf', '27',
    '-preset', 'medium',
    '-pix_fmt', 'yuv420p',
    '-fpsmax', String(MAX_FPS),
    ...(hdr ? ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'] : []),
    '-c:a', 'aac',
    '-b:a', '96k',
    '-movflags', '+faststart',
    '-map_metadata', '-1',
    '-threads', '2',
    '-f', 'mp4',
    '-y',
    output
  ];
}

/** True when the MP4's `moov` box comes before `mdat` (the browser can start playing early). */
function hasFaststart(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const head = Buffer.alloc(16);
    let pos = 0;
    for (let i = 0; i < 64 && pos + 8 <= size; i += 1) {
      fs.readSync(fd, head, 0, 16, pos);
      let boxSize = head.readUInt32BE(0);
      const type = head.toString('latin1', 4, 8);
      if (type === 'moov') return true;
      if (type === 'mdat') return false;
      if (boxSize === 1) boxSize = Number(head.readBigUInt64BE(8));
      if (boxSize < 8) return false;
      pos += boxSize;
    }
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

/** Checks the encoded file itself. Throws a VideoError describing the first problem. */
async function verifyOutput(file, source) {
  if (!fs.existsSync(file) || fs.statSync(file).size === 0) throw new VideoError('output missing or empty');
  const out = await probe(file);
  const v = out.video;
  const problems = [];
  if (!v) problems.push('no video stream');
  else {
    if (v.codec !== 'h264') problems.push(`codec ${v.codec}`);
    if (v.pixFmt !== 'yuv420p') problems.push(`pix_fmt ${v.pixFmt}`);
    if (Math.max(v.width, v.height) > MAX_EDGE) problems.push(`size ${v.width}x${v.height}`);
    const src = displaySize(source);
    if (v.width > src.width || v.height > src.height) problems.push('upscaled');
    // Orientation: a portrait source must stay portrait, a landscape one landscape.
    if (src.width !== src.height && (src.width > src.height) !== (v.width > v.height)) problems.push('orientation changed');
    if (v.fps > MAX_FPS + 0.05) problems.push(`fps ${v.fps}`);
  }
  if (!(out.duration > 0)) problems.push('no duration');
  if (source.audio && (!out.audio || out.audio.codec !== 'aac')) problems.push('audio missing');
  if (!hasFaststart(file)) problems.push('no faststart');
  if (problems.length) throw new VideoError(`output check failed: ${problems.join(', ')}`);
  return out;
}

/** JPEG poster from the optimized video: ~1 s in, or the first frame for very short clips. */
async function makePoster(video, duration, posterPath, opts = {}) {
  const at = duration > 1 ? '1' : '0';
  const { code } = await runFfmpeg(
    ['-hide_banner', '-nostdin', '-ss', at, '-i', video, '-frames:v', '1', '-map_metadata', '-1',
      '-vf', SCALE_FILTER, '-q:v', '3', '-f', 'image2', '-c:v', 'mjpeg', '-y', posterPath],
    { timeoutMs: 2 * 60 * 1000, ...opts }
  );
  const buf = fs.existsSync(posterPath) ? fs.readFileSync(posterPath) : null;
  if (code !== 0 || !buf || buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new VideoError('poster generation failed', 'Fotoja e videos nuk u krijua.');
  }
}

/**
 * Full pipeline: probe the source, encode to `outPath`, verify it, make the poster.
 * The caller owns the paths and moves/cleans them up. Returns details for logs and tests.
 */
async function optimizeVideo(input, outPath, posterPath, { onSpawn } = {}) {
  const source = await probe(input, { onSpawn });
  if (!source.video || !source.video.width) {
    throw new VideoError('source has no readable video stream', 'Skedari nuk është video e lexueshme.');
  }
  const hdr = isHdr(source);
  const args = buildEncodeArgs(input, outPath, { hdr });
  const { code, stderr } = await runFfmpeg(args, { onSpawn });
  if (code !== 0) {
    const last = stderr.trim().split(/\r?\n/).slice(-3).join(' | ');
    throw new VideoError(`ffmpeg exit ${code}: ${last}`, 'Kjo video nuk mund të konvertohej (format ose kodek i pambështetur).');
  }
  const out = await verifyOutput(outPath, source);
  await makePoster(outPath, out.duration, posterPath, { onSpawn });
  return { source, output: out, hdr };
}

module.exports = {
  ffmpegPath,
  ffmpegAvailable,
  runFfmpeg,
  probe,
  parseProbe,
  isHdr,
  displaySize,
  buildEncodeArgs,
  hasFaststart,
  verifyOutput,
  makePoster,
  optimizeVideo,
  VideoError,
  SCALE_FILTER,
  MAX_EDGE
};
