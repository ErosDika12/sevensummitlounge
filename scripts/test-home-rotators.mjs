// Homepage rotators: Menu (only the food category chosen in Admin → Ballina, max six cards, rotating
// inside it) and Gallery (random, no duplicates), clicks and pause/resume. Runs the real frontend logic (frontend/src/homeRotation.js) with fake timers,
// so minutes of 7-second rotations are checked instantly and the same way every run.
//   node --test scripts/test-home-rotators.mjs
import { test, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  ROTATE_MS,
  MENU_SLOTS,
  GALLERY_SLOTS,
  homeMenuItems,
  homeMenuCategory,
  ringSlice,
  nextRingStart,
  menuViewerList,
  galleryViewerList,
  createGalleryRotation,
  createRotationClock
} from '../frontend/src/homeRotation.js';

/* ---------- Fixtures shaped like the live /api/menu and /api/gallery ---------- */

// Same categories and item counts as production (190 items), deliberately NOT in Menu order,
// so the test proves the order comes from the shared Menu ordering, not from the API.
const LIVE = [
  ['drinks', 'Shampanjë', 5], ['food', 'Pjata Shtesë', 16], ['drinks', 'Birrat', 19], ['drinks', 'Verëra', 29],
  ['food', 'Sallata', 9], ['drinks', 'Koktella', 16], ['drinks', 'Shots', 7], ['food', 'Meny Ditore', 17],
  ['drinks', 'Raki', 10], ['drinks', 'Whiskey', 12], ['drinks', 'Vodka', 3], ['food', 'Oferte Ditore', 6],
  ['drinks', 'Gin', 7], ['drinks', 'Rum', 3], ['drinks', 'Tequila', 5], ['food', 'Pjata Kryesore', 18],
  ['drinks', 'Likere', 6], ['drinks', 'Cognac', 2]
];

function menuFixture() {
  return LIVE.map(([type, name, n], c) => ({
    id: 100 + c,
    type,
    name,
    // Item ids are not in display order either; the API's item order must be kept as it is.
    items: Array.from({ length: n }, (_, k) => ({
      id: (100 + c) * 1000 + (n - 1 - k), // unique, reverse of display order
      name: `${name} #${k + 1}`,
      description: k % 2 ? 'përshkrim' : '',
      image: k % 5 === 4 ? null : `/uploads/menu/${c}-${k}-large.webp`,
      variants: k % 5 === 4 ? null : { small: `/uploads/menu/${c}-${k}-small.webp` }
    }))
  }));
}
const MENU = menuFixture();

const PHOTOS = Array.from({ length: 57 }, (_, i) => ({ id: 300 - i, type: 'photo', thumb: `/uploads/gallery/${i}-small.webp`, alt: `Foto ${i}` }));

// Seeded random numbers, so "random" gallery runs are reproducible.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Harness: the rotators driven by the real clock and fake timers ---------- */

beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(() => mock.timers.reset());

/** Moves fake time forward in small steps, so timers scheduled by a tick also fire on time. */
function advance(ms) {
  for (let done = 0; done < ms; done += 250) mock.timers.tick(Math.min(250, ms - done));
}

/** Homepage Menu preview as Home.jsx runs it: only the chosen food category, start at 0, +6 every tick. */
function startMenu(categories, chosen = 0, label = 'Ofertat Ditore') {
  const list = homeMenuItems(categories, chosen, label);
  let start = 0;
  const pages = [ringSlice(list, start, MENU_SLOTS)];
  const clock = createRotationClock({
    onTick: () => {
      start = nextRingStart(list.length, start, MENU_SLOTS);
      pages.push(ringSlice(list, start, MENU_SLOTS));
    }
  });
  clock.update({ inView: true, enabled: list.length > MENU_SLOTS });
  return { list, pages, clock };
}

const label = (item) => item.categoryName;
const byName = (name) => MENU.find((c) => c.name === name);

/* ---------- 1–5: Menu (only the food category chosen in Admin → Ballina) ---------- */

test('1. Scenario A: nothing chosen -> Ofertat Ditore only, its six items, no rotation (AL and EN)', () => {
  const { list, pages, clock } = startMenu(MENU, 0);
  const offers = byName('Oferte Ditore').items.map((i) => i.id);
  assert.deepEqual(list.map((i) => i.id), offers, 'all Ofertat Ditore items, in the API order');
  assert.deepEqual(pages[0].map(label), Array(6).fill('Ofertat Ditore'));
  advance(ROTATE_MS * 10);
  assert.equal(pages.length, 1, 'exactly six items: nothing rotates');
  assert.equal(clock.hasPendingTick(), false);
  const en = MENU.map((c) => ({ ...c, name: c.name === 'Oferte Ditore' ? 'Daily Offers' : c.name }));
  assert.deepEqual(homeMenuItems(en, 0, 'Daily Specials').map(label), Array(6).fill('Daily Specials'));
  // Same canonical id in both languages.
  assert.deepEqual(homeMenuItems(en, byName('Meny Ditore').id, 'Daily Specials').map((i) => i.id), byName('Meny Ditore').items.map((i) => i.id));
});

test('2. Scenario B/C: Meny Ditore (17 items) -> only Meny Ditore, max six, every 7 s, loops inside it', () => {
  const meny = byName('Meny Ditore');
  const { list, pages } = startMenu(MENU, meny.id);
  assert.equal(list.length, 17);
  advance(ROTATE_MS - 1);
  assert.equal(pages.length, 1, 'no change before 7 s');
  advance(1);
  assert.equal(pages.length, 2, 'first change at exactly 7 s');
  advance(ROTATE_MS * 20);
  for (const page of pages) {
    assert.ok(page.length <= MENU_SLOTS, 'never more than six cards');
    assert.equal(page.length, MENU_SLOTS);
    assert.ok(page.every((i) => i.categoryId === meny.id), 'only Meny Ditore items');
    assert.equal(new Set(page.map((i) => i.id)).size, page.length, 'no duplicates on screen');
  }
  // One after another the items are exactly Meny Ditore's own order, repeated (it loops inside it).
  pages.flat().forEach((item, k) => assert.equal(item.id, meny.items[k % 17].id, `position ${k}`));
});

test('3. Scenario C: every food category with more than six items rotates only through itself', () => {
  for (const c of MENU.filter((x) => x.type === 'food' && x.items.length > MENU_SLOTS)) {
    const { pages } = startMenu(MENU, c.id);
    advance(ROTATE_MS * 12);
    assert.ok(pages.length > 1, `${c.name} rotates`);
    assert.ok(pages.flat().every((i) => i.categoryId === c.id), `${c.name}: no other category ever appears`);
    assert.ok(pages.flat().every((i) => i.type === 'food'), 'never drinks');
    mock.timers.reset();
    mock.timers.enable({ apis: ['setTimeout'] });
  }
});

test('4. Scenario D: a category with fewer than six items shows only those, no padding, no rotation', () => {
  const small = { id: 999, type: 'food', name: 'Supa', items: [{ id: 1, name: 'A', image: null }, { id: 2, name: 'B', image: '/x.webp' }, { id: 3, name: 'C', image: '/y.webp' }] };
  const menu = [...MENU, small];
  const { list, pages, clock } = startMenu(menu, 999);
  assert.deepEqual(list.map((i) => i.id), [1, 2, 3]);
  assert.deepEqual(pages[0].map((i) => i.id), [1, 2, 3], 'three cards, nothing added from other categories');
  advance(ROTATE_MS * 5);
  assert.equal(pages.length, 1, 'no rotation');
  assert.equal(clock.hasPendingTick(), false);
  // An empty food category shows nothing (never another category's food).
  assert.deepEqual(homeMenuItems([...MENU, { id: 998, type: 'food', name: 'Bosh', items: [] }], 998, 'x'), []);
});

test('5. Scenario E + safety: changing the choice starts fresh; drinks / missing ids fall back to Ofertat Ditore; order never random', () => {
  // E: switch from Pjata Kryesore (mid-rotation) to Sallata -> starts at Sallata's first item.
  const kryesore = startMenu(MENU, byName('Pjata Kryesore').id);
  advance(ROTATE_MS * 2);
  assert.equal(kryesore.pages.at(-1)[0].id, byName('Pjata Kryesore').items[12].id);
  const sallata = startMenu(MENU, byName('Sallata').id);
  assert.equal(sallata.pages[0][0].id, byName('Sallata').items[0].id, 'new choice starts from its first item');
  assert.ok(sallata.pages[0].every((i) => i.categoryId === byName('Sallata').id));
  // A drinks category can never be the homepage category; a deleted category falls back too.
  assert.equal(homeMenuCategory(MENU, byName('Birrat').id).name, 'Oferte Ditore');
  assert.equal(homeMenuCategory(MENU, 424242).name, 'Oferte Ditore');
  // Order comes from the data, never from Math.random.
  const original = Math.random;
  try {
    Math.random = seeded(1);
    const a = homeMenuItems(menuFixture(), byName('Meny Ditore').id, 'x').map((i) => i.id);
    Math.random = seeded(999);
    const b = homeMenuItems(menuFixture(), byName('Meny Ditore').id, 'x').map((i) => i.id);
    assert.deepEqual(a, b);
  } finally {
    Math.random = original;
  }
});

/* ---------- 6–8: Gallery ---------- */

test('6. Gallery sets are random (and not just the newest nine)', () => {
  const firstSets = new Set();
  for (let seed = 1; seed <= 20; seed += 1) {
    firstSets.add(createGalleryRotation(PHOTOS, GALLERY_SLOTS, seeded(seed)).visible.map((p) => p.id).join(','));
  }
  assert.ok(firstSets.size >= 19, `20 runs gave only ${firstSets.size} different first sets`);
  const newest = PHOTOS.slice(0, 9).map((p) => p.id).join(',');
  assert.ok(!firstSets.has(newest));
  // Same seed -> same sets (deterministic in tests).
  const a = createGalleryRotation(PHOTOS, 9, seeded(7));
  const b = createGalleryRotation(PHOTOS, 9, seeded(7));
  for (let k = 0; k < 10; k += 1) assert.deepEqual(a.advance(), b.advance());
});

test('7. Gallery never shows the same photo twice at once; videos are left out', () => {
  const withVideo = [...PHOTOS, { id: 999, type: 'video', thumb: '/v.jpg' }];
  const rot = createGalleryRotation(withVideo, GALLERY_SLOTS, seeded(3));
  const ids = new Set(PHOTOS.map((p) => p.id));
  for (let k = 0; k < 500; k += 1) {
    const set = k === 0 ? rot.visible : rot.advance();
    assert.equal(set.length, GALLERY_SLOTS);
    assert.equal(new Set(set.map((p) => p.id)).size, GALLERY_SLOTS, `set ${k} has a duplicate`);
    for (const p of set) assert.ok(ids.has(p.id), 'only published photos, no video');
  }
  // Fewer than nine photos: all of them, once each, and nothing rotates.
  const few = createGalleryRotation(PHOTOS.slice(0, 5), GALLERY_SLOTS, seeded(1));
  assert.equal(few.rotates, false);
  assert.equal(new Set(few.visible.map((p) => p.id)).size, 5);
  assert.deepEqual(few.advance(), few.visible);
  // Duplicate rows in the data still give unique photos.
  const dup = createGalleryRotation([...PHOTOS.slice(0, 12), ...PHOTOS.slice(0, 12)], GALLERY_SLOTS, seeded(2));
  for (let k = 0; k < 50; k += 1) assert.equal(new Set(dup.advance().map((p) => p.id)).size, GALLERY_SLOTS);
});

test('8. Gallery shows every photo before repeating, and never the same photos twice in a row', () => {
  const rot = createGalleryRotation(PHOTOS, GALLERY_SLOTS, seeded(11));
  const sets = [rot.visible];
  for (let k = 0; k < 300; k += 1) sets.push(rot.advance());
  // First round: 6 full sets = 54 different photos; all 57 within 7 sets.
  assert.equal(new Set(sets.slice(0, 6).flat().map((p) => p.id)).size, 54);
  assert.equal(new Set(sets.slice(0, 7).flat().map((p) => p.id)).size, 57);
  // 57 photos >= 18: two sets in a row never share a photo.
  for (let k = 1; k < sets.length; k += 1) {
    const before = new Set(sets[k - 1].map((p) => p.id));
    assert.ok(!sets[k].some((p) => before.has(p.id)), `sets ${k - 1} and ${k} share a photo`);
  }
  // Fair: over 301 sets every photo appears about equally often.
  const counts = new Map();
  for (const p of sets.flat()) counts.set(p.id, (counts.get(p.id) || 0) + 1);
  assert.equal(counts.size, 57);
  const values = [...counts.values()];
  assert.ok(Math.max(...values) - Math.min(...values) <= 2, `uneven: ${Math.min(...values)}..${Math.max(...values)}`);
});

/* ---------- 9: clicks ---------- */

test('9. A click opens the clicked item: Menu in its own category, Gallery at that photo', () => {
  const meny = byName('Meny Ditore');
  const { list, pages } = startMenu(MENU, meny.id);
  advance(ROTATE_MS * 6); // a few groups, including the wrap-around
  for (const page of pages) {
    for (const item of page) {
      const v = menuViewerList(list, item);
      assert.equal(v.items[v.index].id, item.id);
      assert.equal(v.categoryName, item.categoryName);
      const category = MENU.find((c) => c.id === item.categoryId);
      assert.deepEqual(v.items.map((i) => i.id), category.items.map((i) => i.id));
    }
  }
  const rot = createGalleryRotation(PHOTOS, GALLERY_SLOTS, seeded(5));
  for (let k = 0; k < 20; k += 1) {
    const set = rot.advance();
    set.forEach((photo, slot) => {
      const v = galleryViewerList(set, photo);
      assert.equal(v.index, slot);
      assert.equal(v.items[v.index].id, photo.id);
    });
  }
});

/* ---------- 10: pause / resume ---------- */

test('10. Pause and resume: off screen, hidden tab, open viewer; no catch-up; independent', () => {
  let ticks = 0;
  const changes = [];
  const clock = createRotationClock({ onTick: () => (ticks += 1), onRunningChange: (r) => changes.push(r) });

  advance(ROTATE_MS * 3);
  assert.equal(ticks, 0, 'does not run before its section is on screen');

  clock.update({ inView: true });
  advance(ROTATE_MS * 2);
  assert.equal(ticks, 2);

  for (const [pause, resume] of [
    [{ held: true }, { held: false }], // viewer open
    [{ tabVisible: false }, { tabVisible: true }], // tab hidden
    [{ inView: false }, { inView: true }], // scrolled away
    [{ enabled: false }, { enabled: true }]
  ]) {
    const before = ticks;
    advance(3000); // part-way through an interval
    clock.update(pause);
    assert.equal(clock.hasPendingTick(), false);
    advance(ROTATE_MS * 20);
    assert.equal(ticks, before, `paused by ${JSON.stringify(pause)}`);
    clock.update(resume);
    advance(ROTATE_MS - 1);
    assert.equal(ticks, before, 'waits a full interval after resuming');
    advance(1);
    assert.equal(ticks, before + 1, 'exactly one change after resuming, never several at once');
  }

  // New data or language: the wait starts again from zero.
  const before = ticks;
  advance(5000);
  clock.restart();
  advance(ROTATE_MS - 1);
  assert.equal(ticks, before);
  advance(1);
  assert.equal(ticks, before + 1);

  // Two rotators are independent: holding one does not stop the other.
  let other = 0;
  const second = createRotationClock({ onTick: () => (other += 1) });
  second.update({ inView: true });
  clock.update({ held: true });
  advance(ROTATE_MS * 3);
  assert.equal(other, 3);
  assert.equal(ticks, before + 1);

  // Unmount: nothing left behind.
  clock.dispose();
  second.dispose();
  assert.equal(clock.hasPendingTick(), false);
  assert.equal(second.hasPendingTick(), false);
  advance(ROTATE_MS * 5);
  assert.equal(other, 3);
  assert.equal(changes[0], true);
  assert.equal(changes.at(-1), false);
});

/* ---------- 11: every card has a thumbnail or the placeholder ---------- */

test('11. Every Menu card has a real thumbnail or uses the placeholder; frames stay fixed', () => {
  for (const item of MENU.filter((c) => c.type === 'food').flatMap((c) => homeMenuItems(MENU, c.id, 'x'))) {
    if (item.image) assert.ok(item.variants?.small || item.image);
    else assert.equal(item.image, null); // rendered with .menu-item-no-img (same fixed 4:5 box)
  }
  const rot = createGalleryRotation(PHOTOS, GALLERY_SLOTS, seeded(9));
  for (let k = 0; k < 30; k += 1) for (const p of rot.advance()) assert.ok(p.thumb, 'gallery thumbnail present');
});

/* ---------- 12: homepage category by restaurant time (Kosovo, Europe/Belgrade) ---------- */

test('12. Schedule: Breakfast 07-11, Daily Offers 11-13, Main Dishes 13-07 (winter and summer time)', async () => {
  const { homeCategoryAt, homeScheduleAt, scheduledSlot } = await import('../frontend/src/homeRotation.js');
  // The old 07-09 "daily" setting and the morning item lists are still in the database but ignored.
  const S = { home_schedule_daily: '5', home_schedule_breakfast: '10', home_schedule_offers: '20', home_schedule_mains: '30', home_menu_category: '99' };
  const expect = {
    '06:59': 30, '07:00': 10, '08:59': 10, '09:00': 10, '10:59': 10, '11:00': 20, '12:59': 20,
    '13:00': 30, '23:59': 30, '00:00': 30, '02:00': 30
  };
  // Winter (CET, UTC+1) and summer (CEST, UTC+2): same local results.
  for (const [day, offset] of [['2026-11-23', '+01:00'], ['2026-07-15', '+02:00']]) {
    for (const [hm, id] of Object.entries(expect)) {
      assert.equal(homeCategoryAt(new Date(`${day}T${hm}:00${offset}`), S), id, `${day} ${hm}`);
    }
  }
  // 06:59 -> 07:00 next morning, across midnight.
  assert.equal(homeCategoryAt(new Date('2026-11-24T07:00:00+01:00'), S), 10, '07:00 next morning');
  // Daylight-saving days (Europe/Belgrade: 29 Mar 2026 02:00 -> 03:00, 25 Oct 2026 03:00 -> 02:00).
  assert.equal(homeCategoryAt(new Date('2026-03-29T04:30:00Z'), S), 30, '06:30 CEST on the spring change day');
  assert.equal(homeCategoryAt(new Date('2026-03-29T05:30:00Z'), S), 10, '07:30 CEST on the spring change day');
  assert.equal(homeCategoryAt(new Date('2026-10-25T08:30:00Z'), S), 10, '08:30 UTC = 09:30 CET on the autumn change day');
  assert.equal(homeCategoryAt(new Date('2026-10-25T11:30:00Z'), S), 20, '11:30 UTC = 12:30 CET on the autumn change day');
  // Every hour belongs to exactly one of the three periods.
  for (let h = 0; h < 24; h += 1) assert.ok(['breakfast', 'offers', 'mains'].includes(scheduledSlot(h)), `hour ${h}`);
  // Visitor's own timezone does not matter: the same instant gives the same category.
  assert.equal(homeCategoryAt(new Date('2026-11-23T12:30:00Z'), S), 30, '13:30 Kosovo = 12:30 UTC -> mains');
  // A period without its category -> the Admin's homepage category, nothing invented.
  assert.equal(homeCategoryAt(new Date('2026-11-23T11:30:00+01:00'), { ...S, home_schedule_offers: '' }), 99);
  assert.equal(homeCategoryAt(new Date('2026-11-23T08:00:00+01:00'), { ...S, home_schedule_breakfast: '' }), 99);
  // Old morning item lists no longer filter anything: the whole breakfast category is shown.
  const M = { ...S, home_morning_items: '3,1', home_breakfast_items: '7,8' };
  assert.deepEqual(homeScheduleAt(new Date('2026-11-23T08:00:00+01:00'), M), { slot: 'breakfast', categoryId: 10 });
});

test('12b. Homepage Menu shows the whole chosen category', () => {
  const cats = [{ id: 5, name: 'Oferte Ditore', type: 'food', items: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }, { id: 3, name: 'C' }] }];
  assert.deepEqual(homeMenuItems(cats, 5, 'x').map((i) => i.id), [1, 2, 3]);
});
