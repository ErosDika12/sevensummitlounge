const crypto = require('crypto');
const { Router } = require('express');
const db = require('../db');
const storage = require('../storage');
const { removeUnreferencedFiles, galleryRowMedia } = require('../media-cleanup');
const { hashPassword, verifyPassword } = require('../password');
const { requireAdmin, createAdminToken, bumpTokenVersion } = require('../middleware/auth');
const { requireMainAdmin, setSessionCookie, clearSessionCookie } = require('../middleware/adminRoles');
const { loginRateLimit, recordLoginSuccess } = require('../middleware/rateLimit');
const { sameOriginGuard } = require('../middleware/csrf');
const { asyncRouter } = require('../middleware/async');
const { logAdminActivity, formatNotificationRow, importNotificationsRegistry } = require('../activity');
const videoQueue = require('../video-queue');
const { receiveImage, receiveVideo, receiveVideoThumb, blobUploadToken, storePhoto, storeVideoThumb } = require('../upload');

const router = asyncRouter(Router());

// Ids are whole numbers; anything else cannot exist (Postgres would reject it as invalid input).
router.param('id', (req, res, next, id) => (/^\d{1,9}$/.test(id) ? next() : res.status(404).json({ error: 'Nuk u gjet.' })));

// Every admin response carries current, possibly sensitive state: never
// let a CDN/browser cache it.
router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// CSRF defense-in-depth for state-changing requests. Login/logout don't rely
// on an existing session yet, but still shouldn't be driven cross-site.
router.use(sameOriginGuard);

// Sends one file straight to private storage (see upload.js); the route that uses it comes next.
router.post('/blob-upload', requireAdmin, blobUploadToken);

// Generic, identical response for "no such email" and "wrong password" -
// never confirm which one it was.
const GENERIC_LOGIN_ERROR = 'Email ose fjalëkalimi është i gabuar.';

function findAdminByEmail(email) {
  return db.prepare('SELECT * FROM admins WHERE LOWER(email) = LOWER(?)').get(email.trim());
}

const UNKNOWN_EMAIL_HASH = hashPassword(crypto.randomBytes(16).toString('hex'));

router.post('/login', loginRateLimit, async (req, res) => {
  const email = String(req.body?.email || '').trim().slice(0, 254);
  const password = String(req.body?.password || '').slice(0, 128);
  if (!email || !password) {
    return res.status(400).json({ error: 'Shkruani email-in dhe fjalëkalimin.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(401).json({ error: GENERIC_LOGIN_ERROR });
  }

  const admin = await findAdminByEmail(email);
  if (!admin) {
    verifyPassword(password, UNKNOWN_EMAIL_HASH); // same time as a wrong password: does not reveal which emails exist
    return res.status(401).json({ error: GENERIC_LOGIN_ERROR });
  }

  const { valid, legacy } = verifyPassword(password, admin.password_hash);
  if (!valid) {
    return res.status(401).json({ error: GENERIC_LOGIN_ERROR });
  }

  // Suspended accounts get the same generic error as a wrong password -
  // this does not confirm to an anonymous caller that the email exists.
  if (admin.status !== 'active') {
    return res.status(401).json({ error: GENERIC_LOGIN_ERROR });
  }

  // A correct password just proved who this is: only now does it make
  // sense to clear any failure count that was building up for this
  // account/IP (e.g. the admin mistyping it a couple of times earlier).
  await recordLoginSuccess(req);

  if (legacy) {
    // Transparent, one-time migration off the old unsalted SHA-256 format.
    const rehashed = hashPassword(password);
    await db.prepare('UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?').run(rehashed, Date.now(), admin.id);
  }

  const { token, exp } = createAdminToken(admin.id, admin.token_version ?? 1);
  setSessionCookie(req, res, token, exp);
  res.json({
    ok: true,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role, status: admin.status },
    expiresAt: exp
  });
});

router.post('/logout', requireAdmin, async (req, res) => {
  // Bumping token_version invalidates every token for this admin, not just
  // this one (see auth.js). Logging out logs out everywhere: a documented tradeoff.
  await bumpTokenVersion(req.admin.id);
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

// Lightweight keep-alive: the admin UI calls this while the user is typing/clicking.
// requireAdmin itself renews the session; nothing else to do here.
router.post('/ping', requireAdmin, async (_req, res) => {
  res.json({ ok: true });
});

router.get('/me', requireAdmin, async (req, res) => {
  const { id, email, name, role, status } = req.admin;
  res.json({ ok: true, admin: { id, email, name, role, status } });
});

// --- Notifications (main admin only) ---
router.get('/notifications', requireAdmin, requireMainAdmin, async (_req, res) => {
  await importNotificationsRegistry();
  const rows = (await db.prepare(
      `SELECT n.id, n.message, n.section, n.actor_admin_id, n.actor_email, n.actor_name,
              n.action, n.details, n.read, n.created_at, a.name AS actor_name_join, a.email AS actor_email_join
       FROM admin_notifications n
       LEFT JOIN admins a ON a.id = n.actor_admin_id
       ORDER BY n.created_at DESC
       LIMIT 100`
    )
    .all())
    .map((row) => ({
      id: row.id,
      section: row.section,
      action: row.action,
      details: row.details,
      read: row.read,
      created_at: row.created_at,
      actor_email: row.actor_email || row.actor_email_join,
      actor_name: row.actor_name || row.actor_name_join,
      message: formatNotificationRow({
        ...row,
        actor_email: row.actor_email || row.actor_email_join,
        actor_name: row.actor_name || row.actor_name_join
      })
    }));
  res.json(rows);
});

router.put('/notifications/read-all', requireAdmin, requireMainAdmin, async (_req, res) => {
  await db.prepare('UPDATE admin_notifications SET read = 1').run();
  res.json({ ok: true });
});

router.put('/notifications/:id/read', requireAdmin, requireMainAdmin, async (req, res) => {
  await db.prepare('UPDATE admin_notifications SET read = 1 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// --- Admin management (main admin only) ---
router.get('/admins', requireAdmin, requireMainAdmin, async (_req, res) => {
  const admins = await db.prepare('SELECT id, email, name, role, status, created_at, updated_at FROM admins ORDER BY role DESC, created_at ASC')
    .all();
  res.json(admins);
});

router.get('/admins/:id/activity', requireAdmin, requireMainAdmin, async (req, res) => {
  const rows = await db.prepare(
      'SELECT * FROM admin_activity WHERE admin_id = ? ORDER BY created_at DESC LIMIT 50'
    )
    .all(req.params.id);
  res.json(rows);
});

router.get('/activity', requireAdmin, requireMainAdmin, async (_req, res) => {
  const rows = await db.prepare(
      `SELECT act.*, a.name AS admin_name, a.email AS admin_email
       FROM admin_activity act
       JOIN admins a ON a.id = act.admin_id
       ORDER BY act.created_at DESC
       LIMIT 200`
    )
    .all();
  res.json(rows);
});

router.post('/admins', requireAdmin, requireMainAdmin, async (req, res) => {
  const { email, name, password } = req.body;
  if (!email?.trim() || !name?.trim() || !password) {
    return res.status(400).json({ error: 'Plotësoni të gjitha fushat.' });
  }
  if (password.length < 12) {
    return res.status(400).json({ error: 'Fjalëkalimi duhet të ketë të paktën 12 karaktere.' });
  }

  const exists = await db.prepare('SELECT id FROM admins WHERE LOWER(email) = LOWER(?)').get(email.trim());
  if (exists) return res.status(400).json({ error: 'Ky email ekziston tashmë.' });

  const now = Date.now();
  const r = await db.prepare(
      `INSERT INTO admins (email, name, password_hash, role, status, created_at, updated_at)
       VALUES (?, ?, ?, 'website_editor', 'active', ?, ?)`
    )
    .run(email.trim(), name.trim(), hashPassword(password), now, now);

  await logAdminActivity(req.admin, 'settings', 'created admin', name.trim());
  res.json({ id: r.lastInsertRowid });
});

router.put('/admins/:id/suspend', requireAdmin, requireMainAdmin, async (req, res) => {
  const target = await db.prepare('SELECT * FROM admins WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Admini nuk u gjet.' });
  if (target.role === 'main_admin') {
    return res.status(403).json({ error: 'Nuk mund të pezulloni administratorin kryesor.' });
  }

  const now = Date.now();
  await db.prepare("UPDATE admins SET status = 'suspended', updated_at = ? WHERE id = ?").run(now, req.params.id);
  await bumpTokenVersion(target.id); // kills any session already in flight immediately
  await logAdminActivity(req.admin, 'settings', 'suspended admin', target.name);
  res.json({ ok: true });
});

router.put('/admins/:id/activate', requireAdmin, requireMainAdmin, async (req, res) => {
  const target = await db.prepare('SELECT * FROM admins WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Admini nuk u gjet.' });

  const now = Date.now();
  await db.prepare("UPDATE admins SET status = 'active', updated_at = ? WHERE id = ?").run(now, req.params.id);
  await logAdminActivity(req.admin, 'settings', 'activated admin', target.name);
  res.json({ ok: true });
});

router.delete('/admins/:id', requireAdmin, requireMainAdmin, async (req, res) => {
  const target = await db.prepare('SELECT * FROM admins WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Admini nuk u gjet.' });
  if (target.role === 'main_admin') {
    return res.status(403).json({ error: 'Nuk mund të fshini administratorin kryesor.' });
  }

  await db.prepare('DELETE FROM admins WHERE id = ?').run(req.params.id); // ON DELETE CASCADE drops sessions too
  await logAdminActivity(req.admin, 'settings', 'deleted admin', target.name);
  res.json({ ok: true });
});

// --- Settings / content / contact ---
router.get('/settings', requireAdmin, async (_req, res) => {
  const rows = await db.prepare("SELECT key, value FROM settings WHERE key NOT LIKE 'admin_%'").all();
  res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

// Every Admin page owns its own settings. A save must name its page (?section=) and may
// contain only that page's keys, so one page can never overwrite another page's content.
const SETTINGS_SECTIONS = {
  ballina: [
    'site_name_sq', 'site_name_en', 'tagline_sq', 'tagline_en', 'home_intro_sq', 'home_intro_en',
    'hero_video', 'hero_videos', 'home_menu_text_sq', 'home_menu_text_en', 'home_gallery_text_sq', 'home_gallery_text_en',
    'home_story_text_sq', 'home_story_text_en', 'home_highlights_sq', 'home_highlights_en', 'home_story_image',
    'home_menu_category', 'home_schedule_daily', 'home_schedule_breakfast', 'home_schedule_offers',
    'home_schedule_mains', 'home_morning_items', 'home_breakfast_items'
  ],
  // Admin → Policy, Terms & Copyright (its own page; Ballina can no longer save these).
  legal: ['privacy_text_sq', 'privacy_text_en', 'terms_text_sq', 'terms_text_en', 'copyright_text_sq', 'copyright_text_en'],
  historia: ['about_text_sq', 'about_text_en', 'about_timeline'],
  kontakti: ['phone', 'whatsapp', 'instagram', 'facebook', 'address_sq', 'address_en', 'hours_sq', 'hours_en', 'maps_url', 'review_url',
    'rating_google_score', 'rating_google_count', 'rating_google_url',
    'rating_tripadvisor_score', 'rating_tripadvisor_count', 'rating_tripadvisor_url', 'rating_checked_sq', 'rating_checked_en']
};
const MAX_SETTING_LENGTH = 6000;

// '' (default video), a Gallery video, or a file uploaded from Ballina that still exists.
async function heroVideoAllowed(v) {
  if (!v) return true;
  if (await db.prepare("SELECT 1 FROM videos WHERE src = ? AND status = 'ready'").get(v)) return true;
  return /^\/uploads\/hero\/[\w.-]+$/.test(v) && Boolean(storage.publicKey(v)) && storage.publicExists(v);
}

// '' (default picture) or a picture that is already in the Gallery.
async function galleryImageAllowed(v) {
  if (!v) return true;
  for (const r of await db.prepare('SELECT image, thumb, variants FROM gallery').all()) {
    if (r.image === v || r.thumb === v) return true;
    try {
      if (r.variants && Object.values(JSON.parse(r.variants)).includes(v)) return true;
    } catch {
      /* ignore malformed variants */
    }
  }
  return false;
}

// '' (default cards) or up to four { title, text } cards.
function highlightsValid(v) {
  if (!v) return true;
  let cards;
  try {
    cards = JSON.parse(v);
  } catch {
    return false;
  }
  return (
    Array.isArray(cards) &&
    cards.length <= 4 &&
    cards.every((c) => c && typeof c.title === 'string' && typeof c.text === 'string' && c.title.length <= 80 && c.text.length <= 300)
  );
}

// A Gallery photo, or a stored Gallery or timeline file that is still there even when no Gallery
// record lists that exact path. Otherwise one old milestone would block every save.
async function timelinePhotoAllowed(v) {
  if (!v || (await galleryImageAllowed(v))) return true;
  return /^\/uploads\/(gallery|timeline)\//.test(v) && Boolean(storage.publicKey(v)) && storage.publicExists(v);
}

// Rreth nesh timeline: '' or up to 40 milestones
// { id, date, image, thumb, focus_x, focus_y, title_sq, title_en, text_sq, text_en, published }.
// The photo is a Gallery photo or one uploaded for the timeline. A draft may be incomplete;
// a PUBLISHED milestone needs a date (a year alone is fine), a photo and the Albanian title.
const TIMELINE_LIMITS = { id: 40, date: 40, image: 400, thumb: 400, title_sq: 120, title_en: 120, text_sq: 1200, text_en: 1200 };
async function timelineEntryValid(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
  if (!Object.entries(TIMELINE_LIMITS).every(([k, max]) => typeof (m[k] ?? '') === 'string' && String(m[k] ?? '').length <= max)) return false;
  for (const k of ['focus_x', 'focus_y']) {
    if (m[k] != null && !(typeof m[k] === 'number' && m[k] >= 0 && m[k] <= 100)) return false;
  }
  if (m.published != null && typeof m.published !== 'boolean') return false;
  if (!(await timelinePhotoAllowed(String(m.image || ''))) || !(await timelinePhotoAllowed(String(m.thumb || '')))) return false;
  const has = (k) => String(m[k] || '').trim() !== '';
  if (m.published) return has('date') && has('image') && has('title_sq');
  return has('date') || has('title_sq') || has('image');
}
async function timelineValid(v) {
  if (!v) return true;
  let list;
  try {
    list = JSON.parse(v);
  } catch {
    return false;
  }
  if (!Array.isArray(list) || list.length > 40) return false;
  for (const m of list) if (!(await timelineEntryValid(m))) return false;
  return true;
}

// Timeline photos uploaded but no longer used by any milestone (replaced, removed, or uploaded and
// then cancelled) are removed after a day. Only files in uploads/timeline are ever touched here;
// Gallery and Menu photos used by the timeline are never deleted.
async function cleanupTimelineUploads() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const stale = (await storage.listPublic('/uploads/timeline/')).filter((f) => f.at < cutoff).map((f) => f.url);
  if (stale.length) await removeUnreferencedFiles(stale, null);
}

router.put('/settings', requireAdmin, async (req, res) => {
  const section = String(req.query.section || '');
  const allowed = SETTINGS_SECTIONS[section];
  if (!allowed) return res.status(400).json({ error: 'Faqja e Admin-it që po ruhet mungon ose nuk njihet.' });
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Të dhënat e pavlefshme.' });
  }
  const keys = Object.keys(req.body);
  const foreign = keys.filter((k) => !allowed.includes(k));
  if (foreign.length) {
    return res.status(400).json({ error: `Këto fusha nuk ruhen nga kjo faqe: ${foreign.join(', ')}` });
  }
  for (const k of keys) {
    const v = req.body[k];
    if (v != null && typeof v !== 'string' && typeof v !== 'number') return res.status(400).json({ error: `Vlerë e pavlefshme: ${k}` });
    if (String(v ?? '').length > MAX_SETTING_LENGTH) return res.status(400).json({ error: `Teksti është shumë i gjatë: ${k}` });
  }
  if ('hero_video' in req.body && !(await heroVideoAllowed(String(req.body.hero_video ?? '')))) {
    return res.status(400).json({ error: 'Videoja e zgjedhur nuk ekziston.' });
  }
  // Homepage rotation: comma-separated Gallery video srcs. Unknown or repeated entries are dropped
  // (a video deleted from the Gallery never blocks a save).
  if ('hero_videos' in req.body) {
    const ready = new Set((await db.prepare("SELECT src FROM videos WHERE status = 'ready'").all()).map((v) => v.src));
    const list = String(req.body.hero_videos ?? '').split(',').filter((v) => ready.has(v));
    req.body.hero_videos = [...new Set(list)].slice(0, 100).join(',');
  }
  if ('home_story_image' in req.body && !(await galleryImageAllowed(String(req.body.home_story_image ?? '')))) {
    return res.status(400).json({ error: 'Fotoja e zgjedhur nuk ekziston në Galeri.' });
  }
  // '' (default: Ofertat Ditore) or the id of an existing FOOD category: the homepage Menu preview
  // shows only that category, so a drinks category or a missing one is refused.
  if ('home_menu_category' in req.body) {
    const v = String(req.body.home_menu_category ?? '');
    if (v !== '' && !(/^\d{1,9}$/.test(v) && await db.prepare("SELECT 1 FROM categories WHERE id = ? AND type = 'food'").get(Number(v)))) {
      return res.status(400).json({ error: 'Zgjidhni një kategori ushqimi që ekziston.' });
    }
  }
  // Homepage schedule: each period '' (uses the homepage category above) or an existing FOOD category.
  for (const k of ['home_schedule_daily', 'home_schedule_breakfast', 'home_schedule_offers', 'home_schedule_mains']) {
    if (!(k in req.body)) continue;
    const v = String(req.body[k] ?? '');
    if (v !== '' && !(/^\d{1,9}$/.test(v) && await db.prepare("SELECT 1 FROM categories WHERE id = ? AND type = 'food'").get(Number(v)))) {
      return res.status(400).json({ error: 'Zgjidhni një kategori ushqimi që ekziston.' });
    }
  }
  // Items assigned to 07-09 / 09-11: '' or a comma-separated list of existing FOOD item ids (at most 100).
  for (const k of ['home_morning_items', 'home_breakfast_items']) {
    if (!(k in req.body)) continue;
    const v = String(req.body[k] ?? '');
    const ids = v === '' ? [] : v.split(',');
    const isFood = db.prepare("SELECT 1 FROM items i JOIN categories c ON c.id = i.category_id WHERE i.id = ? AND c.type = 'food'");
    let valid = ids.length <= 100 && ids.every((x) => /^\d{1,9}$/.test(x));
    for (const x of valid ? ids : []) valid = valid && Boolean(await isFood.get(Number(x)));
    if (!valid) {
      return res.status(400).json({ error: 'Artikujt e zgjedhur për mëngjes janë të pavlefshëm.' });
    }
  }
  if ('about_timeline' in req.body && !(await timelineValid(String(req.body.about_timeline ?? '')))) {
    return res.status(400).json({ error: 'Vija kohore është e pavlefshme. Një ngjarje e publikuar duhet të ketë datë ose vit, foto dhe titull në shqip.' });
  }
  // Links are shown as links on the website: only http(s) addresses, never javascript: and the like.
  for (const k of keys.filter((x) => /^(instagram|facebook|maps_url|review_url|rating_\w+_url)$/.test(x))) {
    if (req.body[k] && !/^https?:\/\/\S+$/i.test(String(req.body[k]).trim())) {
      return res.status(400).json({ error: `Lidhja duhet të fillojë me https:// (${k}).` });
    }
  }
  for (const k of ['home_highlights_sq', 'home_highlights_en']) {
    if (k in req.body && !highlightsValid(String(req.body[k] ?? ''))) {
      return res.status(400).json({ error: 'Kartat e Ballinës janë të pavlefshme (deri në 4 karta me titull dhe tekst).' });
    }
  }

  const prevHero = (await db.prepare("SELECT value FROM settings WHERE key = 'hero_video'").get())?.value || '';
  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  await db.transaction(async () => {
    for (const k of keys) await upsert.run(k, String(req.body[k] ?? ''));
  })();
  // Switching away from a video uploaded in Ballina removes that file once the new choice is saved.
  if ('hero_video' in req.body && prevHero.startsWith('/uploads/hero/') && prevHero !== String(req.body.hero_video ?? '')) {
    await removeUnreferencedFiles([prevHero], null);
  }
  if ('about_timeline' in req.body) await cleanupTimelineUploads();
  await logAdminActivity(req.admin, section === 'kontakti' ? 'contact' : 'text', 'updated settings', `${section}: ${keys.join(', ')}`);
  res.json({ ok: true });
});

// Ballina: upload a new hero video. It is optimized by the video queue first; the current homepage
// video stays in use until the optimized file is ready (then the queue switches hero_video).
router.post('/hero-video', requireAdmin, receiveVideo, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nuk u ngarkua video.' });
  const job = await videoQueue.enqueue({ target: 'hero', source: req.file.filename });
  await logAdminActivity(req.admin, 'text', 'uploaded hero video', '');
  res.json({ job: await videoQueue.jobStatus(job) });
});

// Latest Ballina upload: waiting / active / done / failed (polled by Admin → Ballina).
router.get('/hero-video/job', requireAdmin, async (_req, res) => {
  const job = await db.prepare("SELECT * FROM video_jobs WHERE target = 'hero' ORDER BY id DESC LIMIT 1").get();
  videoQueue.kick();
  res.json({ job: await videoQueue.jobStatus(job) });
});

router.post('/video-jobs/:id/retry', requireAdmin, async (req, res) => {
  const r = await videoQueue.retry(Number(req.params.id));
  if (!r.ok) {
    return res.status(r.reason === 'source-missing' ? 410 : 400).json({
      error: r.reason === 'source-missing' ? 'Skedari origjinal mungon; ngarkojeni videon përsëri.' : 'Kjo video nuk mund të provohet përsëri.'
    });
  }
  res.json({ ok: true });
});

router.put('/password', requireAdmin, requireMainAdmin, async (req, res) => {
  const { current, next } = req.body;
  const { valid } = verifyPassword(current, req.admin.password_hash);
  if (!valid) {
    // 400, not 401: the Admin app treats every 401 as an expired session and leaves the page,
    // so the visitor would never see this message.
    return res.status(400).json({ error: 'Fjalëkalimi aktual është i gabuar.' });
  }
  if (!next || next.length < 12 || next === 'local-dev-admin-change-me') {
    return res.status(400).json({ error: 'Fjalëkalimi i ri duhet të ketë të paktën 12 karaktere dhe të mos jetë i parazgjedhur.' });
  }

  const hash = hashPassword(next);
  const now = Date.now();
  await db.prepare('UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?').run(hash, now, req.admin.id);
  await db.prepare(
    "INSERT INTO settings (key, value) VALUES ('admin_password_source', 'user') ON CONFLICT(key) DO UPDATE SET value = 'user'"
  ).run();

  // Every existing session for this admin: including the one making this
  // request: is invalidated; the caller must log in again with the new
  // password. This is what actually makes a password change meaningful.
  await bumpTokenVersion(req.admin.id);
  clearSessionCookie(req, res);

  await logAdminActivity(req.admin, 'settings', 'changed password');
  res.json({ ok: true, reauthRequired: true });
});

// --- Menu categories ---
router.get('/categories', requireAdmin, async (_req, res) => {
  res.json(await db.prepare('SELECT * FROM categories ORDER BY sort, id').all());
});

router.post('/categories', requireAdmin, async (req, res) => {
  const { name, name_en, type, note, note_en } = req.body;
  const max = (await db.prepare('SELECT COALESCE(MAX(sort), -1) AS m FROM categories').get()).m;
  const r = await db.prepare(
      'INSERT INTO categories (name, name_en, type, note, note_en, sort) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(name, name_en || null, type || 'food', note || null, note_en || null, max + 1);
  await logAdminActivity(req.admin, 'menu', 'created category', name);
  res.json({ id: r.lastInsertRowid });
});

router.put('/categories/:id', requireAdmin, async (req, res) => {
  const { name, name_en, type, note, note_en, sort } = req.body;
  await db.prepare(
    'UPDATE categories SET name=?, name_en=?, type=?, note=?, note_en=?, sort=? WHERE id=?'
  ).run(name, name_en || null, type, note || null, note_en || null, sort ?? 0, req.params.id);
  await logAdminActivity(req.admin, 'menu', 'updated category', name);
  res.json({ ok: true });
});

router.delete('/categories/:id', requireAdmin, async (req, res) => {
  const cat = await db.prepare('SELECT name FROM categories WHERE id = ?').get(req.params.id);
  await db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  await logAdminActivity(req.admin, 'menu', 'deleted category', cat?.name || '');
  res.json({ ok: true });
});

// --- Menu items ---
router.get('/items', requireAdmin, async (_req, res) => {
  res.json(await db.prepare('SELECT * FROM items ORDER BY category_id, sort, id').all());
});

// EUR, optional: '' or null = no price. Returns undefined when the value is not a valid price.
function asPrice(value) {
  if (value == null || String(value).trim() === '') return null;
  const n = Number(String(value).trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < 10000 ? Math.round(n * 100) / 100 : undefined;
}
const BAD_PRICE = { error: 'Çmimi duhet të jetë një numër më i madh se 0, ose bosh.', error_en: 'The price must be a number above 0, or empty.' };

function asAvailable(value) {
  return value === 1 || value === true || value === '1' ? 1 : 0;
}

router.post('/items', requireAdmin, async (req, res) => {
  const { category_id, name, name_en, description, description_en, price, image, available } = req.body;
  const newPrice = asPrice(price);
  if (newPrice === undefined) return res.status(400).json(BAD_PRICE);
  const max = (await db.prepare('SELECT COALESCE(MAX(sort), -1) AS m FROM items WHERE category_id = ?').get(category_id)).m;
  const r = await db.prepare(
      `INSERT INTO items (category_id, name, name_en, description, description_en, price, image, available, sort, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      category_id,
      name,
      name_en || null,
      description || null,
      description_en || null,
      newPrice,
      image || null,
      asAvailable(available),
      max + 1,
      Date.now()
    );
  await logAdminActivity(req.admin, 'menu', 'created item', `'${name}'`);
  res.json({ id: r.lastInsertRowid });
});

router.put('/items/:id', requireAdmin, async (req, res) => {
  const { category_id, name, name_en, description, description_en, price, image, available, sort } = req.body;
  const current = await db.prepare('SELECT image, price FROM items WHERE id = ?').get(req.params.id);
  if (!current) return res.status(404).json({ error: 'Artikulli nuk u gjet.' });
  // No price field sent: the stored price stays. An empty one clears it.
  const newPrice = price === undefined ? current.price : asPrice(price);
  if (newPrice === undefined) return res.status(400).json(BAD_PRICE);
  if ((image || null) !== current.image) {
    await db.prepare('UPDATE items SET variants = NULL, orientation = NULL WHERE id = ?').run(req.params.id);
  }
  await db.prepare(
    `UPDATE items SET category_id=?, name=?, name_en=?, description=?, description_en=?,
     price=?, image=?, available=?, sort=? WHERE id=?`
  ).run(
    category_id,
    name,
    name_en || null,
    description || null,
    description_en || null,
    newPrice,
    image || null,
    asAvailable(available),
    sort ?? 0,
    req.params.id
  );
  await logAdminActivity(req.admin, 'menu', 'updated item', `'${name}'`);
  res.json({ ok: true });
});

// Moves items to another category of the SAME type (e.g. beers into "Birrat Draft"). Only the
// category (and the position at the end of the new category) changes: names, descriptions, prices,
// photos and availability stay exactly as they are.
router.post('/items/move', requireAdmin, async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number) : [];
  const target = await db.prepare('SELECT id, name, type FROM categories WHERE id = ?').get(Number(req.body?.category_id));
  if (!target) return res.status(400).json({ error: 'Kategoria e re nuk ekziston.' });
  if (!ids.length || ids.length > 200 || !ids.every((n) => Number.isInteger(n) && n > 0) || new Set(ids).size !== ids.length) {
    return res.status(400).json({ error: 'Zgjidhni të paktën një artikull.' });
  }
  const getItem = db.prepare('SELECT i.id, i.name, c.type FROM items i JOIN categories c ON c.id = i.category_id WHERE i.id = ?');
  const rows = [];
  for (const n of ids) rows.push(await getItem.get(n));
  if (rows.some((r) => !r)) return res.status(404).json({ error: 'Një artikull nuk u gjet. Rifreskoni faqen.' });
  if (rows.some((r) => r.type !== target.type)) {
    return res.status(400).json({ error: 'Artikujt mund të zhvendosen vetëm në një kategori të të njëjtit lloj.' });
  }
  let max = (await db.prepare('SELECT COALESCE(MAX(sort), -1) AS m FROM items WHERE category_id = ?').get(target.id)).m;
  const move = db.prepare('UPDATE items SET category_id = ?, sort = ? WHERE id = ?');
  await db.transaction(async () => {
    for (const r of rows) await move.run(target.id, (max += 1), r.id);
  })();
  await logAdminActivity(req.admin, 'menu', 'moved items', `${rows.length} → '${target.name}'`);
  res.json({ ok: true, moved: rows.length });
});

// Removes ONLY the photo of one item (the item stays). Files are never deleted here: the same
// file may still be used by other items or by the Gallery.
router.delete('/items/:id/image', requireAdmin, async (req, res) => {
  const item = await db.prepare('SELECT id, name, image FROM items WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Artikulli nuk u gjet.' });
  if (req.query.expect && req.query.expect !== (item.image || '')) {
    return res.status(409).json({ error: 'Fotoja e këtij artikulli ka ndryshuar ndërkohë. Rifreskoni faqen.' });
  }
  await db.prepare('UPDATE items SET image = NULL, variants = NULL, orientation = NULL WHERE id = ?').run(item.id);
  await logAdminActivity(req.admin, 'menu', 'removed item photo', `'${item.name}'`);
  res.json({ ok: true });
});

router.delete('/items/:id', requireAdmin, async (req, res) => {
  const item = await db.prepare('SELECT name FROM items WHERE id = ?').get(req.params.id);
  await db.prepare('DELETE FROM items WHERE id = ?').run(req.params.id);
  await logAdminActivity(req.admin, 'menu', 'deleted item', item?.name ? `'${item.name}'` : '');
  res.json({ ok: true });
});

router.post('/items/:id/image', requireAdmin, receiveImage, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nuk u ngarkua foto.', error_en: 'No photo was uploaded.' });
  const item = await db.prepare('SELECT name, image, variants FROM items WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Artikulli nuk u gjet.' });
  const p = await storePhoto(req.file, { folder: 'menu', format: req.body.format, crop: req.body.crop });
  if (!p.ok) return res.status(p.status).json({ error: p.error, error_en: p.error_en });
  await db.prepare('UPDATE items SET image = ?, variants = ?, orientation = ? WHERE id = ?').run(p.variants.large, JSON.stringify(p.variants), p.orientation, req.params.id);
  // The previous photo's files go only if nothing else (another item or the Gallery) still uses them.
  let old = [];
  try { old = item.variants ? Object.values(JSON.parse(item.variants)) : []; } catch { old = []; }
  await removeUnreferencedFiles([item.image, ...old].filter((u) => typeof u === 'string' && u.startsWith('/uploads/menu/')), null);
  await logAdminActivity(req.admin, 'menu', 'updated item image', item.name ? `'${item.name}'` : '');
  res.json({ image: p.variants.large, variants: p.variants, orientation: p.orientation });
});

// --- Rreth nesh timeline photo upload ---
// Same pipeline as the Gallery: the Admin crops a LANDSCAPE 4:3 rectangle (the timeline photo is
// landscape), the server checks the resolution (no upscaling), writes 480/960/1440 px WebP files under uploads/timeline and keeps the
// original privately. Nothing in the database changes here: the milestone is saved separately.
router.post('/timeline/photo', requireAdmin, receiveImage, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nuk u ngarkua foto.', error_en: 'No photo was uploaded.' });
  const p = await storePhoto(req.file, { folder: 'timeline', format: 'landscape', crop: req.body.crop });
  if (!p.ok) return res.status(p.status).json({ error: p.error, error_en: p.error_en });
  await logAdminActivity(req.admin, 'text', 'uploaded timeline photo', '');
  res.json({ image: p.variants.medium, thumb: p.variants.small, variants: p.variants });
});

// --- Gallery photos ---
// Same order as the public /api/media feed: newest first.
router.get('/gallery', requireAdmin, async (_req, res) => {
  res.json(await db.prepare('SELECT * FROM gallery ORDER BY COALESCE(created_at, 0) DESC, id DESC').all());
});

const NO_PHOTO = { ok: false, status: 400, error: 'Nuk u ngarkua foto.', error_en: 'No photo was uploaded.' };
const storeGalleryPhoto = (req) =>
  req.file ? storePhoto(req.file, { folder: 'gallery', format: req.body.format, crop: req.body.crop }) : NO_PHOTO;

router.post('/gallery/:id/image', requireAdmin, receiveImage, async (req, res) => {
  const old = await db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id);
  if (!old) return res.status(404).json({ error: 'Fotoja nuk u gjet.', error_en: 'Photo not found.' });
  const p = await storeGalleryPhoto(req);
  if (!p.ok) return res.status(p.status).json({ error: p.error, error_en: p.error_en });

  // Point the row at the new files. The old files stay untouched until this succeeds.
  try {
    await db.prepare('UPDATE gallery SET image=?, thumb=?, orientation=?, width=?, height=?, variants=? WHERE id=?').run(
      p.variants.large, p.variants.small, p.orientation, p.width, p.height, JSON.stringify(p.variants), old.id
    );
  } catch {
    await removeUnreferencedFiles(Object.values(p.variants), p.baseName);
    return res.status(500).json({ error: 'Fotoja nuk u zëvendësua. Provoni përsëri.', error_en: 'The photo could not be replaced. Please try again.' });
  }
  // Now remove the previous files, unless another row (e.g. a menu item) still uses them.
  const { urls, base } = galleryRowMedia(old);
  await removeUnreferencedFiles(urls, base);
  await logAdminActivity(req.admin, 'gallery', 'replaced photo', old.alt || old.category);
  res.json({ id: old.id, image: p.variants.large, thumb: p.variants.small, variants: p.variants, orientation: p.orientation });
});

// The database only accepts these five Gallery categories (CHECK constraint). Anything else is
// refused with a 400 BEFORE the insert, so a bad value can never throw inside the handler.
const GALLERY_CATEGORIES = ['food', 'drinks', 'interior', 'exterior', 'atmosphere'];
const badCategory = (c) => c !== undefined && c !== '' && !GALLERY_CATEGORIES.includes(c);
const BAD_CATEGORY = { error: 'Kategoria nuk është e vlefshme.', error_en: 'The category is not valid.' };

router.post('/gallery', requireAdmin, receiveImage, async (req, res) => {
  const { category, alt, alt_en } = req.body;
  if (badCategory(category)) return res.status(400).json(BAD_CATEGORY);
  const p = await storeGalleryPhoto(req);
  if (!p.ok) return res.status(p.status).json({ error: p.error, error_en: p.error_en });
  const max = (await db.prepare('SELECT COALESCE(MAX(sort), -1) AS m FROM gallery').get()).m;
  const r = await db.prepare(
      `INSERT INTO gallery (image, thumb, category, alt, alt_en, sort, created_at, orientation, width, height, variants)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(p.variants.large, p.variants.small, category || 'food', alt || '', alt_en || null, max + 1, Date.now(), p.orientation, p.width, p.height, JSON.stringify(p.variants));
  await logAdminActivity(req.admin, 'gallery', 'uploaded photo', alt || category);
  res.json({ id: r.lastInsertRowid, image: p.variants.large, thumb: p.variants.small, orientation: p.orientation });
});

router.put('/gallery/:id', requireAdmin, async (req, res) => {
  const { category, alt, alt_en, sort } = req.body;
  if (!GALLERY_CATEGORIES.includes(category)) return res.status(400).json(BAD_CATEGORY);
  await db.prepare('UPDATE gallery SET category=?, alt=?, alt_en=?, sort=? WHERE id=?').run(
    category,
    alt,
    alt_en || null,
    sort ?? 0,
    req.params.id
  );
  await logAdminActivity(req.admin, 'gallery', 'updated photo', alt || category);
  res.json({ ok: true });
});

router.delete('/gallery/:id', requireAdmin, async (req, res) => {
  const photo = await db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id);
  await db.prepare('DELETE FROM gallery WHERE id = ?').run(req.params.id);
  // Remove its derivatives and private original, unless another row still uses them.
  if (photo) {
    const { urls, base } = galleryRowMedia(photo);
    await removeUnreferencedFiles(urls, base);
  }
  await logAdminActivity(req.admin, 'gallery', 'deleted photo', photo?.alt || '');
  res.json({ ok: true });
});

// --- Videos ---
router.get('/videos', requireAdmin, async (_req, res) => {
  const latestJob = db.prepare('SELECT * FROM video_jobs WHERE video_id = ? ORDER BY id DESC LIMIT 1');
  const rows = await db.prepare('SELECT * FROM videos ORDER BY COALESCE(created_at, 0) DESC, id DESC').all();
  videoQueue.kick();
  const out = [];
  for (const v of rows) out.push({ ...v, job: v.status === 'ready' ? null : await videoQueue.jobStatus(await latestJob.get(v.id)) });
  res.json(out);
});

router.post('/videos', requireAdmin, receiveVideo, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nuk u ngarkua video.' });
  const { category, title, title_en } = req.body;
  if (badCategory(category)) {
    await storage.removePrivate(`video-sources/${req.file.filename}`);
    return res.status(400).json(BAD_CATEGORY);
  }
  // The record exists right away (status processing, hidden publicly); the queue fills in src and
  // the poster once the optimized MP4 is verified.
  const max = (await db.prepare('SELECT COALESCE(MAX(sort), -1) AS m FROM videos').get()).m;
  const r = await db.prepare(
      "INSERT INTO videos (src, thumb, category, title, title_en, sort, created_at, status) VALUES ('', NULL, ?, ?, ?, ?, ?, 'processing')"
    )
    .run(category || 'food', title || '', title_en || null, max + 1, Date.now());
  const job = await videoQueue.enqueue({ target: 'gallery', videoId: Number(r.lastInsertRowid), source: req.file.filename });
  await logAdminActivity(req.admin, 'gallery', 'uploaded video', title || category);
  res.json({ id: r.lastInsertRowid, status: 'processing', job: await videoQueue.jobStatus(job) });
});

router.post('/videos/:id/thumb', requireAdmin, receiveVideoThumb, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nuk u ngarkua foto.' });
  const prev = await db.prepare('SELECT thumb FROM videos WHERE id = ?').get(req.params.id);
  if (!prev) return res.status(404).json({ error: 'Videoja nuk u gjet.' });
  const thumb = await storeVideoThumb(req.file);
  await db.prepare('UPDATE videos SET thumb = ? WHERE id = ?').run(thumb, req.params.id);
  if (prev.thumb) await removeUnreferencedFiles([prev.thumb], null);
  await logAdminActivity(req.admin, 'gallery', 'updated video thumbnail');
  res.json({ thumb });
});

router.put('/videos/:id', requireAdmin, async (req, res) => {
  const { category, title, title_en, sort } = req.body;
  if (!GALLERY_CATEGORIES.includes(category)) return res.status(400).json(BAD_CATEGORY);
  await db.prepare('UPDATE videos SET category=?, title=?, title_en=?, sort=? WHERE id=?').run(
    category,
    title,
    title_en || null,
    sort ?? 0,
    req.params.id
  );
  await logAdminActivity(req.admin, 'gallery', 'updated video', title || category);
  res.json({ ok: true });
});

router.delete('/videos/:id', requireAdmin, async (req, res) => {
  const video = await db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);
  await videoQueue.cancelForVideo(Number(req.params.id));
  await db.prepare('DELETE FROM videos WHERE id = ?').run(req.params.id);
  if (video) await removeUnreferencedFiles([video.src, video.thumb], null);
  await logAdminActivity(req.admin, 'gallery', 'deleted video', video?.title || '');
  res.json({ ok: true });
});

module.exports = router;
