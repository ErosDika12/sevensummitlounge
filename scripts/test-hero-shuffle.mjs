// Homepage video order: random start that avoids the previous visit's first video, every video
// once per cycle, no repeat across a reshuffle. Usage: node scripts/test-hero-shuffle.mjs
import assert from 'assert';
import fs from 'fs';
const src = fs.readFileSync(new URL('../frontend/src/pages/Home.jsx', import.meta.url), 'utf8');
const fn = src.slice(src.indexOf('export function heroShuffle'), src.indexOf('export default function Home'));
const heroShuffle = new Function(`${fn.replace('export ', '')}; return heroShuffle;`)();
let n = 0;
const ok = (c, l) => { assert.ok(c, l); n += 1; console.log('  PASS ', l); };
const list = ['a', 'b', 'c', 'd'];
const firsts = new Set();
let allPerm = true, neverAvoid = true;
for (let i = 0; i < 500; i += 1) {
  const o = heroShuffle(list, 'b');
  if ([...o].sort().join() !== 'a,b,c,d') allPerm = false;
  if (o[0] === 'b') neverAvoid = false;
  firsts.add(o[0]);
}
ok(allPerm, 'each cycle plays every video exactly once');
ok(neverAvoid, 'never starts with the previous visit\'s first video');
ok(firsts.size === 3, 'first video varies across visits (a, c, d all seen)');
ok(heroShuffle(['x'], 'x')[0] === 'x', 'one video: still plays');
ok(heroShuffle([], 'x').length === 0, 'no videos: empty, no crash');
ok(heroShuffle(['p', 'q'], 'p')[0] === 'q', 'two videos: alternates, no immediate repeat');
console.log(`\nHERO SHUFFLE TEST PASSED (${n} checks)`);
