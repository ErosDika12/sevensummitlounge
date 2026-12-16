#!/usr/bin/env node
/**
 * Admin pages own their own settings, and the Ballina hero video can be uploaded directly.
 *  - a save must name its page (?section=) and contain only that page's keys
 *  - a stale save from one page can never overwrite another page's content
 *  - hero video / story picture / highlight cards are validated on the server
 *  - a hero upload replaces the previous upload only after it succeeds
 *  - Privacy / Terms / Copyright belong only to the Legal page (section "legal"), saved per block
 *  - everything survives a restart (new process, same DATA_DIR, migrations run again)
 * Runs against a temporary DATA_DIR. Usage: node scripts/test-admin-sections.js
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { BACKEND, makeDataDir, startServer, stopServer, makeClient, addTestContent, removeDir, TEST_ADMIN_PASSWORD } = require('./lib-test-server');

let passed = 0;
function ok(cond, label) {
  assert.ok(cond, label);
  passed += 1;
  console.log(`  PASS  ${label}`);
}

function fakeMp4(bytes = 4096) {
  const buf = Buffer.alloc(bytes);
  buf.writeUInt32BE(24, 0);
  buf.write('ftypisom', 4, 'latin1');
  return buf;
}

async function uploadHero(base, session, buf, name = 'hero.mp4', type = 'video/mp4') {
  const fd = new FormData();
  fd.set('video', new Blob([buf], { type }), name);
  const res = await fetch(`${base}/api/admin/hero-video`, { method: 'POST', headers: { Origin: base, Cookie: session }, body: fd });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

// A real (tiny) video: Ballina uploads now go through the ffmpeg queue before they are used.
function realMp4(seconds = 1) {
  const os = require('os');
  const ffmpeg = require('../backend/node_modules/ffmpeg-static');
  const out = path.join(os.tmpdir(), `hero-${process.pid}-${seconds}.mp4`);
  require('child_process').spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=25', '-t', String(seconds), '-c:v', 'libx264', out]);
  const buf = fs.readFileSync(out);
  fs.unlinkSync(out);
  return buf;
}

async function heroAfterQueue(api, session) {
  for (let i = 0; i < 240; i++) {
    const { job } = (await api('/api/admin/hero-video/job', { session })).data;
    if (job && (job.state === 'done' || job.state === 'failed')) return job;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('hero job did not finish');
}

async function main() {
  const dataDir = makeDataDir('sections');
  const port = 5100 + Math.floor(Math.random() * 90);
  let server = await startServer(dataDir, port);
  try {
    let api = makeClient(server.base);
    const login = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    ok(login.status === 200, 'main admin logs in');
    const session = login.session;
    const { foodId } = await addTestContent(server, session);
    const put = (section, body) => api(`/api/admin/settings${section ? `?section=${section}` : ''}`, { method: 'PUT', session, body });

    // --- per-page saves ---
    ok((await put('', { about_text_sq: 'x' })).status === 400, 'a save without a page is rejected');
    ok((await put('unknown', { about_text_sq: 'x' })).status === 400, 'an unknown page is rejected');
    ok((await put('historia', { tagline_sq: 'x' })).status === 400, 'Historia cannot save the slogan (Ballina field)');
    ok((await put('menyja', { drinks_note_sq: 'x' })).status === 400, 'the removed after-midnight notice can no longer be saved');
    ok((await put('kontakti', { admin_password_source: 'x' })).status === 400, 'admin_* keys can never be saved');

    // --- stale data cannot overwrite another page ---
    const stale = (await api('/api/admin/settings', { session })).data; // e.g. a Kontakti tab left open
    ok((await put('ballina', { tagline_sq: 'TEST slogan A' })).status === 200, 'Ballina saves a new slogan');
    ok((await put('kontakti', stale)).status === 400, 'the stale Kontakti page cannot send the whole settings object');
    ok((await put('kontakti', { phone: stale.phone || '', hours_sq: 'TEST orari' })).status === 200, 'Kontakti saves only its own fields');
    let now = (await api('/api/admin/settings', { session })).data;
    ok(now.tagline_sq === 'TEST slogan A' && now.hours_sq === 'TEST orari', 'the slogan saved in Ballina survived the Kontakti save');
    ok((await put('historia', { about_text_sq: 'TEST historia' })).status === 200, 'Historia saves the story');
    now = (await api('/api/admin/settings', { session })).data;
    ok(now.tagline_sq === 'TEST slogan A' && now.hours_sq === 'TEST orari', 'Historia and Menyja saves did not touch other pages');

    // --- Policy, Terms & Copyright: its own Admin page (section "legal") ---
    ok((await put('ballina', { privacy_text_sq: 'x' })).status === 400, 'Ballina can no longer save the Privacy Policy');
    ok((await put('ballina', { copyright_text_en: 'x' })).status === 400, 'Ballina can no longer save the Copyright');
    ok((await put('legal', { tagline_sq: 'x' })).status === 400, 'the Legal page cannot save a Ballina field');
    ok((await put('legal', { privacy_text_sq: 'TEST privatësia 1\nTEST privatësia 2', privacy_text_en: 'TEST privacy EN' })).status === 200, 'Legal saves the Privacy Policy (AL + EN)');
    ok((await put('legal', { terms_text_sq: 'TEST kushtet', terms_text_en: 'TEST terms' })).status === 200, 'Legal saves the Terms (AL + EN)');
    ok((await put('legal', { copyright_text_sq: 'TEST © AL', copyright_text_en: 'TEST © EN' })).status === 200, 'Legal saves the Copyright (AL + EN)');
    ok((await put('legal', { privacy_text_sq: 'TEST privatësia e re', privacy_text_en: 'TEST privacy new' })).status === 200, 'the Privacy block saves again on its own');
    now = (await api('/api/admin/settings', { session })).data;
    ok(now.terms_text_sq === 'TEST kushtet' && now.terms_text_en === 'TEST terms' && now.copyright_text_sq === 'TEST © AL' && now.copyright_text_en === 'TEST © EN', 'saving Privacy did not overwrite Terms or Copyright');
    ok(now.tagline_sq === 'TEST slogan A', 'Legal saves did not touch Ballina');
    ok((await put('ballina', { tagline_sq: 'TEST slogan A', home_intro_sq: 'TEST intro' })).status === 200, 'Ballina saves its own fields');
    now = (await api('/api/admin/settings', { session })).data;
    ok(now.privacy_text_sq === 'TEST privatësia e re' && now.copyright_text_en === 'TEST © EN', 'a Ballina save did not touch the legal texts');
    const legalSq = (await api('/api/settings?lang=sq')).data;
    const legalEn = (await api('/api/settings?lang=en')).data;
    ok(legalSq.privacy_text === 'TEST privatësia e re' && legalEn.privacy_text === 'TEST privacy new', 'public settings: Privacy in each language');
    ok(legalSq.terms_text === 'TEST kushtet' && legalEn.terms_text === 'TEST terms', 'public settings: Terms in each language');
    ok(legalSq.copyright_text === 'TEST © AL' && legalEn.copyright_text === 'TEST © EN', 'public settings: Copyright in each language');
    ok((await put('legal', { terms_text_en: '' })).status === 200 && (await api('/api/settings?lang=en')).data.terms_text === '', 'an emptied field is stored empty (the site then shows its built-in text)');
    ok((await api('/api/admin/settings?section=legal', { method: 'PUT', body: { privacy_text_sq: 'NO SESSION' } })).status === 401, 'a Legal save without a session is rejected');
    ok((await api('/api/admin/settings', { session })).data.privacy_text_sq === 'TEST privatësia e re', 'the rejected save changed nothing');

    // --- Ballina → the FOOD category shown on the homepage (only that category) ---
    const cats = (await api('/api/admin/categories', { session })).data;
    const food = cats.find((c) => c.type === 'food' && /meny\s+ditore/i.test(c.name)) || cats.find((c) => c.type === 'food');
    const drinks = cats.find((c) => c.type === 'drinks');
    ok((await put('ballina', { home_menu_category: String(drinks.id) })).status === 400, 'homepage category: a drinks category is rejected');
    ok((await put('ballina', { home_menu_category: '999999' })).status === 400, 'homepage category: a missing category is rejected');
    ok((await put('ballina', { home_menu_category: 'abc' })).status === 400, 'homepage category: a non-id is rejected');
    const beforeMenuCat = (await api('/api/admin/settings', { session })).data;
    ok((await put('ballina', { home_menu_category: String(food.id) })).status === 200, 'homepage category: a food category saves on its own');
    const afterMenuCat = (await api('/api/admin/settings', { session })).data;
    ok(afterMenuCat.tagline_sq === beforeMenuCat.tagline_sq && afterMenuCat.privacy_text_sq === beforeMenuCat.privacy_text_sq, 'saving the homepage category touched no other text');
    ok((await api('/api/settings?lang=en')).data.home_menu_category === String(food.id) && (await api('/api/settings?lang=sq')).data.home_menu_category === String(food.id), 'public settings: the same category id in AL and EN');

    // --- Rreth nesh timeline: drafts, publishing rules, uploads, shared photos ---
    const galRows = (await api('/api/admin/gallery', { session })).data;
    const galPhoto = galRows.find((g) => g.image)?.image;
    const tl = (list) => put('historia', { about_timeline: JSON.stringify(list) });
    ok((await tl([{ id: 'a', date: '2019', image: '/not/in/gallery.jpg', published: false }])).status === 400, 'timeline: a photo that is neither in the Gallery nor uploaded is rejected');
    ok((await tl([{ id: 'a', date: '', image: '', title_sq: '', published: false }])).status === 400, 'timeline: a completely empty draft is rejected');
    ok((await tl([{ id: 'a', date: '', image: '', title_sq: 'TEST pa datë', published: false }])).status === 200, 'timeline: an incomplete DRAFT saves');
    ok((await api('/api/settings?lang=sq')).data.about_timeline.length === 0, 'timeline: a draft is never public');
    ok((await tl([{ id: 'a', date: '2019', image: '', title_sq: 'TEST', published: true }])).status === 400, 'timeline: publishing without a photo is rejected');
    ok((await tl([{ id: 'a', date: '', image: galPhoto, title_sq: 'TEST', published: true }])).status === 400, 'timeline: publishing without a date/year is rejected');
    ok((await tl([{ id: 'a', date: '2019', image: galPhoto, title_sq: '', published: true }])).status === 400, 'timeline: publishing without the Albanian title is rejected');
    ok((await tl([{ id: 'a', date: '2019', image: galPhoto, focus_x: 140, title_sq: 'TEST', published: true }])).status === 400, 'timeline: an out-of-range focal point is rejected');
    const three = [
      { id: 'a', date: 'TEST 2001', image: galPhoto, focus_x: 30, focus_y: 60, title_sq: 'TEST një', title_en: 'TEST one', text_sq: 'p1', text_en: 'e1', published: true },
      { id: 'b', date: 'TEST 2002', image: galPhoto, title_sq: 'TEST dy (draft)', published: false },
      { id: 'c', date: 'TEST 2003', image: galPhoto, title_sq: 'TEST tre', title_en: '', text_sq: 'p3', published: true }
    ];
    ok((await tl(three)).status === 200, 'timeline: two published + one draft save');
    const pubEn = (await api('/api/settings?lang=en')).data.about_timeline;
    ok(pubEn.length === 2 && pubEn[0].title === 'TEST one' && pubEn[0].text === 'e1' && pubEn[0].focus_x === 30 && pubEn[0].focus_y === 60, 'timeline: only published milestones are public, in English, with their focal point');
    ok(pubEn[1].title === 'TEST tre' && pubEn[1].text === 'p3', 'timeline: a missing English text falls back to Albanian');
    ok(!pubEn.some((m) => /draft/.test(m.title)), 'timeline: the draft stays hidden');

    // Upload a timeline photo through the shared pipeline (4:5 crop, no upscaling).
    const sharp = require(path.join(BACKEND, 'node_modules', 'sharp'));
    const big = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: { r: 120, g: 90, b: 60 } } }).jpeg().toBuffer();
    const small = await sharp({ create: { width: 300, height: 225, channels: 3, background: { r: 120, g: 90, b: 60 } } }).jpeg().toBuffer();
    const bigPortrait = await sharp({ create: { width: 1200, height: 1500, channels: 3, background: { r: 120, g: 90, b: 60 } } }).jpeg().toBuffer();
    const upTimeline = async (buf) => {
      const fd = new FormData();
      fd.set('image', new Blob([buf], { type: 'image/jpeg' }), 'm.jpg');
      fd.set('crop', JSON.stringify({ x: 0, y: 0, w: 1, h: 1 }));
      const res = await fetch(`${server.base}/api/admin/timeline/photo`, { method: 'POST', headers: { Origin: server.base, Cookie: session }, body: fd });
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
    ok((await upTimeline(small)).status === 200, 'timeline upload: a small photo is accepted too (no quality filter)');
    const up = await upTimeline(big);
    ok(up.status === 200 && /^\/uploads\/timeline\/[\w.-]+-medium\.webp$/.test(up.data.image) && /-small\.webp$/.test(up.data.thumb), 'timeline upload: medium + small landscape files are created');
    const upMeta = await sharp(require('fs').readFileSync(path.join(dataDir, 'uploads', 'timeline', path.basename(up.data.image)))).metadata();
    ok(upMeta.width === 960 && upMeta.height === 720, 'timeline upload: the medium file is exactly 960×720 (landscape 4:3)');
    ok((await fetch(server.base + up.data.image)).status === 200, 'timeline upload: the photo is served');
    const withUpload = [...three, { id: 'd', date: 'TEST 2004', image: up.data.image, thumb: up.data.thumb, title_sq: 'TEST foto e ngarkuar', published: true }];
    ok((await tl(withUpload)).status === 200, 'timeline: a milestone with an uploaded photo publishes');

    // Shared photos: deleting a Gallery row keeps the file while the timeline still uses it.
    const fdG = new FormData();
    fdG.set('image', new Blob([bigPortrait], { type: 'image/jpeg' }), 'g.jpg');
    fdG.set('format', 'portrait');
    fdG.set('crop', JSON.stringify({ x: 0, y: 0, w: 1, h: 1 }));
    fdG.set('category', 'food');
    fdG.set('alt', 'TEST shared');
    const gRes = await fetch(`${server.base}/api/admin/gallery`, { method: 'POST', headers: { Origin: server.base, Cookie: session }, body: fdG });
    const gId = (await gRes.json()).id;
    const gRow = (await api('/api/admin/gallery', { session })).data.find((g) => g.id === gId);
    const gMedium = JSON.parse(gRow.variants).medium;
    ok((await tl([...withUpload, { id: 'e', date: 'TEST 2005', image: gMedium, title_sq: 'TEST foto e përbashkët', published: true }])).status === 200, 'timeline: a new Gallery photo is used by a milestone');
    ok((await api(`/api/admin/gallery/${gId}`, { method: 'DELETE', session })).status === 200, 'shared photo: the Gallery row is deleted');
    ok((await fetch(server.base + gMedium)).status === 200, 'shared photo: the file stays, because the timeline still uses it');
    ok((await tl(withUpload)).status === 200, 'timeline: the milestone with the removed Gallery photo is deleted (record only)');

    // --- A save without a price field keeps the stored price; photo-only removal keeps the item ---
    const anItem = (await api('/api/admin/items', { session })).data.find((i) => i.price);
    const { price: _p, ...noPrice } = anItem;
    ok((await api(`/api/admin/items/${anItem.id}`, { method: 'PUT', session, body: { ...noPrice, description: 'TEST pa çmim' } })).status === 200, 'item saves without a price');
    let again = (await api('/api/admin/items', { session })).data.find((i) => i.id === anItem.id);
    ok(again.price === anItem.price && again.description === 'TEST pa çmim', 'the stored price is unchanged');
    const savePrice = async (price) => (await api(`/api/admin/items/${anItem.id}`, { method: 'PUT', session, body: { ...anItem, description: 'TEST pa çmim', price } })).status;
    const publicPrice = async () => (await api('/api/menu')).data.flatMap((c) => c.items).find((i) => i.id === anItem.id).price;
    ok((await savePrice('3,50')) === 200 && (await publicPrice()) === 3.5, 'price: "3,50" saves as 3.5 and is public');
    ok((await savePrice('')) === 200 && (await publicPrice()) === null, 'price: an empty field clears it');
    for (const bad of ['abc', -1, 0, 10000]) ok((await savePrice(bad)) === 400, `price: ${bad} is refused`);
    ok((await savePrice(anItem.price)) === 200 && (await publicPrice()) === anItem.price, 'price: set again');
    ok((await api(`/api/admin/items/${anItem.id}/image`, { method: 'DELETE', session })).status === 200, 'photo-only removal');
    again = (await api('/api/admin/items', { session })).data.find((i) => i.id === anItem.id);
    ok(again && again.image === null && again.price === anItem.price, 'the item and its price stay after its photo is removed');

    // --- server-side validation of Ballina media and cards ---
    ok((await put('ballina', { hero_video: 'javascript:alert(1)' })).status === 400, 'hero video: a script URL is rejected');
    ok((await put('ballina', { hero_video: '/uploads/hero/../secret.json' })).status === 400, 'hero video: a path outside uploads/hero is rejected');
    ok((await put('ballina', { hero_video: '/uploads/hero/missing.mp4' })).status === 400, 'hero video: a missing file is rejected');
    ok((await put('ballina', { home_story_image: '/uploads/gallery/not-in-gallery.jpg' })).status === 400, 'story picture: must be a Gallery photo');
    ok((await put('ballina', { home_highlights_sq: 'not json' })).status === 400, 'cards: invalid JSON is rejected');
    ok((await put('ballina', { home_highlights_sq: JSON.stringify(Array(5).fill({ title: 'a', text: 'b' })) })).status === 400, 'cards: more than four are rejected');
    const cards = [{ title: 'TEST kartë', text: 'TEST tekst' }];
    ok((await put('ballina', { home_highlights_sq: JSON.stringify(cards), home_menu_text_sq: 'TEST menu tekst' })).status === 200, 'cards and section text save');
    const pub = (await api('/api/settings?lang=sq')).data;
    ok(Array.isArray(pub.home_highlights) && pub.home_highlights[0].title === 'TEST kartë', 'public settings return the cards');
    ok(pub.home_menu_text === 'TEST menu tekst', 'public settings return the section text');

    // --- Homepage Menu schedule (4 periods) and morning items ---
    ok((await put('ballina', { home_schedule_daily: String(foodId), home_morning_items: '' })).status === 200, 'the 07-09 period can be set to a food category');
    const pub0 = (await api('/api/settings?lang=sq')).data;
    ok(/^\d+$/.test(pub0.home_schedule_daily) && pub0.home_morning_items === '', '07-09 period is public, no morning items chosen');
    const drinksCat = cats.find((c) => c.type === 'drinks');
    ok((await put('ballina', { home_schedule_breakfast: String(drinksCat.id) })).status === 400, 'schedule: a drinks category is rejected');
    ok((await put('ballina', { home_schedule_offers: '999999' })).status === 400, 'schedule: a missing category is rejected');
    ok((await put('ballina', { home_morning_items: '1,abc' })).status === 400, 'morning items: invalid ids are rejected');
    const dailyItems = (await api('/api/admin/items', { session })).data.filter((i) => String(i.category_id) === pub0.home_schedule_daily).slice(0, 2);
    const morning = dailyItems.map((i) => i.id).join(',');
    ok((await put('ballina', { home_schedule_breakfast: '', home_morning_items: morning })).status === 200, 'schedule and morning items save');
    const pub1 = (await api('/api/settings?lang=sq')).data;
    ok(pub1.home_morning_items === morning && pub1.home_schedule_breakfast === '', 'public settings return the schedule and the morning items');
    const allItems = (await api('/api/admin/items', { session })).data;
    const drinkItem = allItems.find((i) => cats.find((c) => c.id === i.category_id)?.type === 'drinks');
    ok((await put('ballina', { home_breakfast_items: String(drinkItem.id) })).status === 400, '09-11 items: a drink is rejected');
    const bf = allItems.filter((i) => cats.find((c) => c.id === i.category_id)?.type === 'food').slice(5, 7).map((i) => i.id).join(',');
    ok((await put('ballina', { home_breakfast_items: bf })).status === 200, '09-11 items save (separate from 07-09)');
    const pub2 = (await api('/api/settings?lang=sq')).data;
    ok(pub2.home_breakfast_items === bf && pub2.home_morning_items === morning, 'public settings return both morning lists, unchanged by each other');

    // --- Move items to another category (e.g. beers into Birrat Draft): only the category changes ---
    const drinkCats = cats.filter((c) => c.type === 'drinks');
    const fromCat = drinkCats.find((c) => allItems.filter((i) => i.category_id === c.id).length >= 2);
    const toCat = drinkCats.find((c) => c.id !== fromCat.id);
    const two = allItems.filter((i) => i.category_id === fromCat.id).slice(0, 2);
    ok((await api('/api/admin/items/move', { method: 'POST', body: { ids: [two[0].id], category_id: food.id } })).status === 401, 'move: requires a session');
    ok((await api('/api/admin/items/move', { method: 'POST', session, body: { ids: [two[0].id], category_id: food.id } })).status === 400, 'move: a drink cannot go into a food category');
    ok((await api('/api/admin/items/move', { method: 'POST', session, body: { ids: [999999], category_id: toCat.id } })).status === 404, 'move: a missing item is refused');
    const mv = await api('/api/admin/items/move', { method: 'POST', session, body: { ids: two.map((i) => i.id), category_id: toCat.id } });
    ok(mv.status === 200 && mv.data.moved === 2, 'move: two drinks move to another drinks category');
    const afterMove = (await api('/api/admin/items', { session })).data.filter((i) => two.some((t) => t.id === i.id));
    ok(
      afterMove.length === 2 &&
        afterMove.every((i) => {
          const was = two.find((t) => t.id === i.id);
          return i.category_id === toCat.id && i.price === was.price && i.image === was.image && i.name === was.name && i.available === was.available;
        }),
      'move: only the category changed (price, photo, name, availability kept)'
    );

    // --- Ballina hero video upload ---
    ok((await uploadHero(server.base, session, Buffer.from('<html>not a video</html>'.padEnd(2048, ' ')))).status === 400, 'a non-video upload is rejected');
    ok(((await api('/api/settings')).data.hero_video || '') === '', 'the current (default) video is kept after a failed upload');
    const up1 = await uploadHero(server.base, session, realMp4(1));
    const first = { status: up1.status, data: { src: (await heroAfterQueue(api, session)).src } };
    ok(first.status === 200 && /^\/uploads\/hero\/[\w.-]+\.mp4$/.test(first.data.src), 'a video uploads from Ballina, is optimized, and lands in uploads/hero');
    ok((await api('/api/settings')).data.hero_video === first.data.src, 'the uploaded video becomes the homepage video');
    ok((await fetch(server.base + first.data.src)).status === 200, 'the uploaded video is served');
    const up2 = await uploadHero(server.base, session, realMp4(2));
    const second = { status: up2.status, data: { src: (await heroAfterQueue(api, session)).src } };
    ok(second.status === 200 && second.data.src !== first.data.src, 'a second upload replaces it');
    ok((await fetch(server.base + first.data.src)).status === 404, 'the previous uploaded file is removed only after the new one is saved');
    ok((await put('ballina', { hero_video: second.data.src })).status === 200, 'an uploaded hero file passes validation');

    // --- restart: new process, same database ---
    await stopServer(server);
    server = await startServer(dataDir, port);
    api = makeClient(server.base);
    ok(/applied 0/.test(server.output()), 'restart applies 0 migrations');
    const after = (await api('/api/settings?lang=sq')).data;
    ok(after.hero_video === second.data.src, 'hero video survives the restart');
    ok((await fetch(server.base + second.data.src)).status === 200, 'hero video file is still served after the restart');
    const login2 = await api('/api/admin/login', { method: 'POST', body: { email: 'admin@sevensummits.local', password: TEST_ADMIN_PASSWORD } });
    ok((await api('/api/admin/settings?section=ballina', { method: 'PUT', session: login2.session, body: { hero_video: '' } })).status === 200, 'switching back to the default video saves');
    ok((await fetch(server.base + second.data.src)).status === 404, 'the uploaded file is removed once the default is chosen');
    ok(after.tagline === 'TEST slogan A' && after.about_text === 'TEST historia' && after.home_highlights?.[0]?.title === 'TEST kartë', 'texts and cards survive the restart');
    ok(after.privacy_text === 'TEST privatësia e re' && after.terms_text === 'TEST kushtet' && after.copyright_text === 'TEST © AL', 'legal texts survive the restart');
    ok(after.home_menu_category === String(food.id), 'the homepage category survives the restart');
    ok(after.about_timeline.length === 3 && after.about_timeline[2].title === 'TEST foto e ngarkuar', 'timeline: published milestones survive the restart (drafts still hidden)');
    ok((await fetch(server.base + after.about_timeline[2].image)).status === 200, 'timeline: the uploaded photo survives the restart');
    ok(fs.existsSync(path.join(dataDir, 'uploads', 'hero')), 'uploads are stored under DATA_DIR');

    console.log(`\nADMIN SECTIONS TEST PASSED (${passed} checks)`);
  } finally {
    await stopServer(server);
    removeDir(dataDir);
  }
}

main().catch((err) => {
  console.error(`\nADMIN SECTIONS TEST FAILED: ${err.message}`);
  process.exit(1);
});
