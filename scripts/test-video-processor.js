#!/usr/bin/env node
/**
 * ffmpeg pipeline (backend/video-processor.js) on generated clips: portrait, landscape 60 fps,
 * small odd-sized, square, with/without audio, iPhone-style HDR (HEVC 10-bit PQ), rotated phone
 * video, very short, GPS metadata, corrupted and truncated input.
 * For each valid input: long edge <= 1280, no upscaling, orientation kept, H.264 yuv420p,
 * <= 30 fps, AAC ~96 kbps when audio exists, faststart, metadata stripped, JPEG poster.
 * Usage: node scripts/test-video-processor.js
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const sharp = require('../backend/node_modules/sharp');
const vp = require('../backend/video-processor');

let passed = 0;
function ok(cond, label) { assert.ok(cond, label); passed += 1; console.log(`  PASS  ${label}`); }

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vp-'));
function gen(name, args) {
  const out = path.join(dir, name);
  const r = spawnSync(vp.ffmpegPath, ['-v', 'error', '-y', ...args, out], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`could not generate ${name}: ${r.stderr}`);
  return out;
}
const T = (size, rate, secs) => ['-f', 'lavfi', '-i', `testsrc2=size=${size}:rate=${rate}`, '-t', String(secs)];
const SINE = ['-f', 'lavfi', '-i', 'sine=f=440:sample_rate=48000'];

async function main() {
  ok(vp.ffmpegAvailable(), `ffmpeg-static binary present (${path.basename(vp.ffmpegPath)})`);
  const args = vp.buildEncodeArgs('in.mp4', 'out.mp4');
  ok(Array.isArray(args) && args.includes('-threads') && args[args.indexOf('-threads') + 1] === '2', 'argument array, 2 encoder threads');
  for (const [k, v] of [['-c:v', 'libx264'], ['-crf', '27'], ['-preset', 'medium'], ['-pix_fmt', 'yuv420p'], ['-fpsmax', '30'], ['-c:a', 'aac'], ['-b:a', '96k'], ['-movflags', '+faststart'], ['-map_metadata', '-1']]) {
    ok(args[args.indexOf(k) + 1] === v, `option ${k} ${v}`);
  }
  ok(args.includes('0:a:0?'), 'audio stream optional (-map 0:a:0?)');
  const src = fs.readFileSync(path.join(__dirname, '..', 'backend', 'video-processor.js'), 'utf8');
  ok(/shell: false/.test(src) && src.includes("const { spawn } = require('child_process');") && !/execSync|execFile|\bexec\s*[,}]/.test(src), 'spawn with shell: false, no exec()');

  const cases = [
    { name: 'portrait 1080x1920 + audio', file: gen('portrait.mp4', [...T('1080x1920', 30, 4), ...SINE, '-shortest', '-c:v', 'libx264', '-crf', '16', '-c:a', 'aac', '-b:a', '256k']), expect: [720, 1280], audio: true },
    { name: 'landscape 1920x1080 60 fps, silent', file: gen('land60.mp4', [...T('1920x1080', 60, 4), '-c:v', 'libx264', '-crf', '16']), expect: [1280, 720] },
    { name: 'small odd 641x481 (no upscale)', file: gen('odd.mkv', ['-f', 'lavfi', '-i', 'testsrc2', '-t', '2', '-vf', 'scale=641:481,format=bgr0', '-c:v', 'ffv1']), expect: [640, 480] },
    { name: 'square 1500x1500', file: gen('square.mp4', [...T('1500x1500', 30, 2), '-c:v', 'libx264']), expect: [1280, 1280] },
    { name: 'iPhone-style HDR (HEVC 10-bit PQ BT.2020)', file: gen('hdr.mov', [...T('1920x1080', 30, 2), '-vf', 'format=yuv420p10le', '-c:v', 'libx265', '-x265-params', 'colorprim=bt2020:transfer=smpte2084:colormatrix=bt2020nc:log-level=error', '-tag:v', 'hvc1']), expect: [1280, 720], hdr: true },
    { name: 'very short 0.4 s', file: gen('short.mp4', [...T('1280x720', 30, 0.4), '-c:v', 'libx264']), expect: [1280, 720] },
    { name: 'webm VP9 + opus', file: gen('clip.webm', [...T('854x480', 30, 2), ...SINE, '-shortest', '-c:v', 'libvpx-vp9', '-b:v', '1M', '-c:a', 'libopus']), expect: [854, 480], audio: true },
    { name: 'GPS / camera metadata', file: gen('gps.mp4', [...T('1280x720', 30, 2), '-c:v', 'libx264', '-metadata', 'location=+42.6629+021.1655/', '-metadata', 'make=Apple', '-metadata', 'model=iPhone 15 Pro']), expect: [1280, 720], gps: true }
  ];
  // Phone video stored landscape with a 90° rotation flag: must come out portrait.
  const rotated = path.join(dir, 'rotated.mp4');
  spawnSync(vp.ffmpegPath, ['-v', 'error', '-y', '-display_rotation', '90', '-i', cases[1].file, '-c', 'copy', rotated]);
  cases.push({ name: 'rotated phone video (90°)', file: rotated, expect: [720, 1280] });

  const rows = [];
  for (const c of cases) {
    const out = path.join(dir, `out-${path.basename(c.file)}.mp4`);
    const poster = path.join(dir, `out-${path.basename(c.file)}.jpg`);
    const r = await vp.optimizeVideo(c.file, out, poster);
    const v = r.output.video;
    ok(v.width === c.expect[0] && v.height === c.expect[1], `${c.name}: ${r.source.video.width}x${r.source.video.height} → ${v.width}x${v.height}`);
    ok(v.codec === 'h264' && v.pixFmt === 'yuv420p' && v.fps <= 30, `${c.name}: h264 yuv420p ${v.fps} fps`);
    ok(v.width % 2 === 0 && v.height % 2 === 0, `${c.name}: even dimensions`);
    if (c.audio) ok(r.output.audio?.codec === 'aac' && r.output.audio.kbps <= 110, `${c.name}: AAC ${r.output.audio?.kbps} kb/s`);
    else ok(!r.output.audio, `${c.name}: silent input stays silent and plays`);
    if (c.hdr) ok(r.hdr && /bt709/.test(v.color), `${c.name}: tone-mapped to SDR BT.709 (${v.color})`);
    ok(vp.hasFaststart(out), `${c.name}: faststart (moov before mdat)`);
    if (c.gps) {
      const info = spawnSync(vp.ffmpegPath, ['-hide_banner', '-i', out], { encoding: 'utf8' }).stderr;
      ok(!/location|iPhone|Apple/i.test(info), `${c.name}: location / make / model removed`);
    }
    const meta = await sharp(poster).metadata();
    ok(meta.format === 'jpeg' && Math.max(meta.width, meta.height) <= 1280 && meta.width === v.width, `${c.name}: JPEG poster ${meta.width}x${meta.height}`);
    const inSize = fs.statSync(c.file).size;
    const outSize = fs.statSync(out).size;
    rows.push({ case: c.name, in: `${r.source.video.width}x${r.source.video.height}`, out: `${v.width}x${v.height}`, inKB: Math.round(inSize / 1024), outKB: Math.round(outSize / 1024), saved: `${Math.round((1 - outSize / inSize) * 100)}%` });
  }

  // Broken inputs: rejected with a clear message, nothing left behind.
  const good = fs.readFileSync(cases[0].file);
  const truncated = path.join(dir, 'truncated.mp4');
  fs.writeFileSync(truncated, good.subarray(0, 4096));
  const garbage = path.join(dir, 'garbage.mp4');
  const g = Buffer.alloc(200000, 7);
  g.writeUInt32BE(24, 0);
  g.write('ftypisom', 4, 'latin1');
  fs.writeFileSync(garbage, g);
  for (const [label, file] of [['truncated MP4', truncated], ['corrupted (valid header, garbage body)', garbage]]) {
    const out = path.join(dir, `bad-${path.basename(file)}`);
    let err = null;
    try { await vp.optimizeVideo(file, out, `${out}.jpg`); } catch (e) { err = e; }
    ok(err instanceof vp.VideoError && err.publicMessage, `${label}: rejected: "${err?.publicMessage}"`);
  }

  console.table(rows);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\nVIDEO PROCESSOR TEST PASSED (${passed} checks)`);
}

main().catch((e) => { console.error(`\nVIDEO PROCESSOR TEST FAILED: ${e.message}`); process.exit(1); });
