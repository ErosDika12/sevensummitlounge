const { Router } = require('express');
const db = require('../db');
const { asyncRouter } = require('../middleware/async');

const router = asyncRouter(Router());

function lang(req) {
  return req.query.lang === 'en' ? 'en' : 'sq';
}

function pick(row, field, l) {
  if (l === 'en') {
    const v = row[`${field}_en`];
    return v != null && String(v).trim() !== '' ? v : '';
  }
  return row[field] || '';
}

// Product/category names must never be blank: if the English name is missing,
// fall back to the original Albanian/base name (traditional dish and brand
// names are intentionally left untranslated).
function pickName(row, l) {
  if (l === 'en') {
    const v = row.name_en;
    if (v != null && String(v).trim() !== '') return v;
  }
  return row.name || '';
}

// Ballina highlight cards: a JSON list of { title, text }; null means "use the default cards".
function parseHighlights(value) {
  if (!value) return null;
  try {
    const cards = JSON.parse(value);
    return Array.isArray(cards) && cards.length ? cards.slice(0, 4).map((c) => ({ title: String(c.title || ''), text: String(c.text || '') })) : null;
  } catch {
    return null;
  }
}

function localized(raw, base, l) {
  const suffix = l === 'en' ? '_en' : '_sq';
  const val = raw[`${base}${suffix}`];
  if (val != null && String(val).trim() !== '') return val;
  if (l === 'sq' && raw[base]) return raw[base];
  return '';
}

router.get('/menu', async (req, res) => {
  const l = lang(req);
  const categories = await db.prepare('SELECT * FROM categories ORDER BY sort, id').all();
  const items = await db.prepare('SELECT * FROM items ORDER BY sort, id').all();
  const byCat = items.reduce((m, item) => {
    if (!item.available) return m;
    (m[item.category_id] = m[item.category_id] || []).push({
      id: item.id,
      category_id: item.category_id,
      name: pickName(item, l),
      description: pick(item, 'description', l) || null,
      price: item.price,
      image: item.image,
      variants: parseVariants(item.variants),
      orientation: item.orientation || null,
      created_at: item.created_at || null
    });
    return m;
  }, {});

  res.json(
    categories.map((c) => ({
      id: c.id,
      name: pickName(c, l),
      type: c.type,
      note: pick(c, 'note', l) || null,
      items: byCat[c.id] || []
    }))
  );
});

function parseVariants(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function photoRow(p, l) {
  return {
    id: p.id,
    type: 'photo',
    image: p.image,
    thumb: p.thumb,
    orientation: p.orientation || null,
    width: p.width || null,
    height: p.height || null,
    variants: parseVariants(p.variants),
    category: p.category,
    created_at: p.created_at,
    alt: pick(p, 'alt', l) || 'Seven Summits Lounge'
  };
}

function videoRow(v, l) {
  return {
    id: v.id,
    type: 'video',
    src: v.src,
    thumb: v.thumb,
    poster: v.thumb,
    category: v.category,
    created_at: v.created_at,
    title: pick(v, 'title', l) || ''
  };
}

router.get('/gallery', async (req, res) => {
  const l = lang(req);
  // Newest first: the same order as the Gallery page and the Admin.
  const rows = await db.prepare('SELECT * FROM gallery ORDER BY COALESCE(created_at, 0) DESC, id DESC').all();
  res.json(rows.map((p) => photoRow(p, l)));
});

router.get('/videos', async (req, res) => {
  const l = lang(req);
  const rows = await db.prepare("SELECT * FROM videos WHERE status = 'ready' ORDER BY COALESCE(created_at, 0) DESC, id DESC").all();
  res.json(rows.map((v) => videoRow(v, l)));
});

/**
 * One chronological feed of photos and videos, newest first. `created_at` is
 * the persistent ordering key, so media type never decides the position and a
 * fresh upload appears at the top on its own. Ties break deterministically.
 */
router.get('/media', async (req, res) => {
  const l = lang(req);
  const photos = (await db.prepare('SELECT * FROM gallery').all()).map((p) => photoRow(p, l));
  const videos = (await db.prepare("SELECT * FROM videos WHERE status = 'ready'").all()).map((v) => videoRow(v, l));
  const media = [...photos, ...videos].sort((a, b) => {
    const at = (b.created_at ?? 0) - (a.created_at ?? 0);
    if (at !== 0) return at;
    if (a.id !== b.id) return b.id - a.id;
    if (a.type === b.type) return 0;
    return a.type === 'photo' ? -1 : 1;
  });
  res.json(media);
});

/**
 * Homepage videos. What was chosen in Admin → Ballina wins: the ticked Gallery videos, in that
 * order, or else the one video uploaded there. With nothing chosen, every ready Gallery video
 * plays and the homepage shuffles them. Videos still being optimized are left out until ready.
 */
function heroVideos(raw, ready) {
  const chosen = String(raw.hero_videos || '').split(',').filter((src) => ready.includes(src));
  if (chosen.length) return { hero_videos: chosen, hero_videos_ordered: true };
  return { hero_videos: raw.hero_video ? [] : ready, hero_videos_ordered: false };
}

/** Ratings shown in Contact: only the ones with a score, a number of reviews and a link to check it. */
function ratings(raw) {
  return [['google', 'Google'], ['tripadvisor', 'TripAdvisor']]
    .map(([key, name]) => ({
      name,
      score: raw[`rating_${key}_score`],
      count: raw[`rating_${key}_count`],
      url: raw[`rating_${key}_url`]
    }))
    .filter((r) => r.score && r.count && r.url);
}

router.get('/settings', async (req, res) => {
  const l = lang(req);
  const rows = await db.prepare("SELECT key, value FROM settings WHERE key NOT LIKE 'admin_%'").all();
  const raw = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const ready = (await db.prepare("SELECT src FROM videos WHERE status = 'ready' ORDER BY id").all()).map((v) => v.src);

  const out = {
    site_name: localized(raw, 'site_name', l) || 'Seven Summits Lounge',
    phone: raw.phone,
    whatsapp: raw.whatsapp,
    instagram: raw.instagram,
    facebook: raw.facebook,
    address: localized(raw, 'address', l),
    maps_url: raw.maps_url,
    hero_image: raw.hero_image,
    hero_video: raw.hero_video || '',
    ...heroVideos(raw, ready),
    home_menu_text: localized(raw, 'home_menu_text', l),
    home_gallery_text: localized(raw, 'home_gallery_text', l),
    home_story_text: localized(raw, 'home_story_text', l),
    home_highlights: parseHighlights(localized(raw, 'home_highlights', l)),
    home_story_image: raw.home_story_image || '',
    home_menu_category: raw.home_menu_category || '',
    // Time-based homepage Menu category (restaurant time): category ids, '' = not set (fallback above).
    home_schedule_daily: raw.home_schedule_daily || '',
    home_schedule_breakfast: raw.home_schedule_breakfast || '',
    home_schedule_offers: raw.home_schedule_offers || '',
    home_schedule_mains: raw.home_schedule_mains || '',
    // Morning items of Menyja Ditore (07-09), item ids chosen in Admin → Ballina; '' = none chosen.
    home_morning_items: raw.home_morning_items || '',
    // Items assigned to 09-11 (Mëngjeset), any food category; '' = none assigned.
    home_breakfast_items: raw.home_breakfast_items || '',
    tagline: localized(raw, 'tagline', l),
    home_intro: localized(raw, 'home_intro', l),
    about_text: localized(raw, 'about_text', l),
    // Rreth nesh timeline, in the visitor's language (only milestones that have a date).
    about_timeline: (() => {
      try {
        const list = JSON.parse(raw.about_timeline || '[]');
        return Array.isArray(list)
          ? // Only PUBLISHED milestones with a date, a photo and a title reach visitors (drafts never do).
            list
              .filter((m) => m && m.published === true && m.date && m.image && m.title_sq)
              .map((m) => ({
                date: m.date,
                image: m.image,
                focus_x: typeof m.focus_x === 'number' ? m.focus_x : 50,
                focus_y: typeof m.focus_y === 'number' ? m.focus_y : 50,
                title: (l === 'en' ? m.title_en : m.title_sq) || m.title_sq || '',
                text: (l === 'en' ? m.text_en : m.text_sq) || m.text_sq || ''
              }))
          : [];
      } catch {
        return [];
      }
    })(),
    hours: localized(raw, 'hours', l),
    // Edited in Admin → Ballina; empty = the website shows its built-in text.
    privacy_text: localized(raw, 'privacy_text', l),
    terms_text: localized(raw, 'terms_text', l),
    copyright_text: localized(raw, 'copyright_text', l),
    review_url: raw.review_url || '',
    ratings: ratings(raw),
    ratings_checked: localized(raw, 'rating_checked', l)
  };

  res.json(out);
});

module.exports = router;
