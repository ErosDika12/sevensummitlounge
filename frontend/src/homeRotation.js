// Logic behind the two homepage rotators (Menu and Gallery). Plain JavaScript with no React and
// no browser APIs, so it is tested in Node with fake timers (scripts/test-home-rotators.mjs).
import { sortedMenu, categoryLabel } from './menuOrder.js';

export const ROTATE_MS = 7000;
export const MENU_SLOTS = 6;
export const GALLERY_SLOTS = 9;

/* ---------- Menu: which category, by restaurant time ---------- */

export const RESTAURANT_TZ = 'Europe/Belgrade'; // Kosovo (CET/CEST, daylight saving included)

/** Hour (0-23) and minute in the restaurant's timezone, whatever the visitor's own timezone is. */
export function restaurantTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: RESTAURANT_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t)?.value);
  return { hour: get('hour') % 24, minute: get('minute') };
}

/**
 * Owner schedule (restaurant time), all 24 hours covered:
 * 07:00-10:59 Breakfast, 11:00-12:59 Daily Offers, 13:00-06:59 Main Dishes.
 */
export function scheduledSlot(hour) {
  if (hour >= 7 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 13) return 'offers';
  return 'mains';
}

/**
 * What the homepage Menu shows at this moment: { slot, categoryId }.
 * A period without its category uses the Admin's homepage category (home_menu_category).
 */
export function homeScheduleAt(date, settings) {
  const slot = scheduledSlot(restaurantTime(date).hour);
  const fallback = Number(settings?.home_menu_category) || 0;
  return { slot, categoryId: Number(settings?.[`home_schedule_${slot}`]) || fallback };
}

/** Category id for the homepage at this moment (see homeScheduleAt). */
export function homeCategoryAt(date, settings) {
  return homeScheduleAt(date, settings).categoryId;
}

/** Milliseconds until the next whole minute (the schedule is re-checked then, no network requests). */
export function msToNextMinute(date = new Date()) {
  return 60000 - (date.getTime() % 60000) + 50;
}

/* ---------- Menu: the one FOOD category chosen in Admin → Ballina ---------- */

/**
 * The food category the homepage Menu preview shows: the one chosen in Admin → Ballina
 * (setting home_menu_category, a category id). Nothing chosen, or the chosen category no longer
 * exists / is not a food category: the first food category in Menu order (Ofertat Ditore).
 */
export function homeMenuCategory(categories, chosenCategoryId) {
  const { food } = sortedMenu(categories);
  return (chosenCategoryId && food.find((c) => c.id === chosenCategoryId)) || food[0] || null;
}

/**
 * The items the homepage Menu preview shows and rotates through: ONLY the chosen food category,
 * in that category's own order (published items only, as the API returns them). Never items from
 * another category, never invented ones.
 */
export function homeMenuItems(categories, chosenCategoryId, dailyOffersLabel) {
  const category = homeMenuCategory(categories, chosenCategoryId);
  if (!category) return [];
  const categoryName = categoryLabel(category, dailyOffersLabel);
  const items = category.items || [];
  return items.map((item) => ({ ...item, categoryId: category.id, categoryName, type: category.type }));
}

/** `size` consecutive items from `start`; after the last item it continues with the first. Never repeats one. */
export function ringSlice(list, start, size) {
  const n = list.length;
  const out = [];
  for (let j = 0; j < Math.min(size, n); j += 1) out.push(list[(start + j) % n]);
  return out;
}

/** Start of the next group of `size`. With `size` items or fewer there is nothing to rotate. */
export function nextRingStart(length, start, size) {
  return length > size ? (start + size) % length : 0;
}

/** The viewer for a clicked homepage item: its own category, opened at that item (like the Menu page). */
export function menuViewerList(sequence, item) {
  // `sequence` is the homepage list (one category), so this is the whole category.
  const items = sequence.filter((it) => it.categoryId === item.categoryId);
  const index = items.findIndex((it) => it.id === item.id);
  return { items, index: Math.max(0, index), categoryName: item.categoryName };
}

/* ---------- Gallery: shuffled queue of every published photo ---------- */

export function shuffle(list, rng = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Random sets of `size` photos. Each set has no duplicates; the next set avoids the photos on
 * screen whenever enough photos exist; every photo is shown once before the queue is reshuffled.
 * With `size` photos or fewer, all of them are shown and nothing rotates.
 */
export function createGalleryRotation(photos, size = GALLERY_SLOTS, rng = Math.random) {
  const seen = new Set();
  // Photos only (no videos in the homepage grid), each photo once.
  const items = (photos || []).filter((p) => p && p.type !== 'video' && !seen.has(p.id) && seen.add(p.id));
  if (items.length <= size) {
    return { rotates: false, visible: items, upcoming: [], advance: () => items };
  }

  // Photos waiting to be shown in this round, in random order (each photo at most once).
  const queue = [];
  function pick(onScreen) {
    const avoid = new Set(onScreen.map((p) => p.id));
    const chosen = [];
    const chosenIds = new Set();
    while (chosen.length < size) {
      let i = queue.findIndex((p) => !avoid.has(p.id) && !chosenIds.has(p.id));
      if (i < 0) {
        // Nothing usable left in this round: a new round of every photo not already waiting,
        // shuffled and queued after the leftovers (so no photo loses its turn).
        const waiting = new Set(queue.map((p) => p.id));
        const fresh = shuffle(
          items.filter((p) => !waiting.has(p.id)),
          rng
        );
        if (fresh.length) {
          queue.push(...fresh);
          continue;
        }
        i = queue.findIndex((p) => !chosenIds.has(p.id)); // too few photos to avoid all on screen
      }
      const [p] = queue.splice(i, 1);
      chosen.push(p);
      chosenIds.add(p.id);
    }
    return chosen;
  }

  let visible = pick([]);
  let upcoming = pick(visible);
  return {
    rotates: true,
    get visible() {
      return visible;
    },
    /** The next set, already chosen so its thumbnails can be preloaded before it appears. */
    get upcoming() {
      return upcoming;
    },
    advance() {
      visible = upcoming;
      upcoming = pick(visible);
      return visible;
    }
  };
}

/** The viewer for a clicked homepage photo: the photos on screen, opened at that photo. */
export function galleryViewerList(visible, photo) {
  return { items: visible, index: Math.max(0, visible.findIndex((p) => p.id === photo.id)) };
}

/* ---------- Timer shared by both rotators ---------- */

/**
 * Calls `onTick` every `intervalMs` while the rotator may run: enabled, its section on screen,
 * the browser tab visible and nothing holding it (an open viewer, a pointer or keyboard focus on
 * the cards). Whenever it stops, the pending tick is dropped; when it runs again it waits one full
 * interval, so it never catches up with several rotations at once.
 */
export function createRotationClock({ intervalMs = ROTATE_MS, onTick, onRunningChange } = {}) {
  const state = { enabled: true, inView: false, tabVisible: true, held: false };
  let timer = null;
  let disposed = false;
  let wasRunning = false;

  const running = () => !disposed && state.enabled && state.inView && state.tabVisible && !state.held;

  function clear() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }
  function schedule() {
    clear();
    if (running()) timer = setTimeout(fire, intervalMs);
  }
  function fire() {
    timer = null;
    if (!running()) return;
    onTick?.();
    schedule();
  }
  function report() {
    const now = running();
    if (now !== wasRunning) {
      wasRunning = now;
      onRunningChange?.(now);
    }
  }

  return {
    update(patch) {
      const before = running();
      Object.assign(state, patch);
      const after = running();
      if (after && !before) schedule();
      else if (!after && before) clear();
      report();
    },
    /** New data or language: wait a full interval before the next change. */
    restart() {
      schedule();
    },
    isRunning: running,
    hasPendingTick: () => timer !== null,
    dispose() {
      disposed = true;
      clear();
      report();
    }
  };
}

/* ---------- Preloading ---------- */

const preloaded = new Set();
/** Warms the browser cache for thumbnails that are about to appear (browser only, each URL once). */
export function preloadImages(urls) {
  if (typeof Image === 'undefined') return;
  for (const url of urls) {
    if (!url || preloaded.has(url)) continue;
    preloaded.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}
