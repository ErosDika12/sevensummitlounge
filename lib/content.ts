import "server-only";
import { query } from "./db";
import type {
  Category,
  Closure,
  EventItem,
  GalleryItem,
  Hours,
  MenuItem,
  Peak,
  Rating,
  Review,
  Settings,
  StoryPhoto,
  Ritual,
  TeamMember,
} from "./types";

export async function getSettings(): Promise<Settings> {
  const rows = await query<{ key: string; value: unknown }>("SELECT key, value FROM settings");
  const out: Record<string, unknown> = {};
  for (const r of rows) out[r.key] = r.value;
  return out as Settings;
}

export async function getHours(): Promise<Hours[]> {
  return query<Hours>("SELECT weekday, opens, closes, closed FROM opening_hours ORDER BY weekday");
}

export async function getClosures(): Promise<Closure[]> {
  return query<Closure>(
    "SELECT id, to_char(date_from,'YYYY-MM-DD') AS date_from, to_char(date_to,'YYYY-MM-DD') AS date_to, note FROM closures ORDER BY date_from"
  );
}

export async function getCategories(all = false): Promise<Category[]> {
  return query<Category>(`SELECT * FROM menu_categories ${all ? "" : "WHERE visible"} ORDER BY sort, id`);
}

export async function getItems(all = false): Promise<MenuItem[]> {
  return query<MenuItem>(`SELECT * FROM menu_items ${all ? "" : "WHERE visible"} ORDER BY sort, id`);
}

export async function getGallery(): Promise<GalleryItem[]> {
  return query<GalleryItem>("SELECT * FROM gallery ORDER BY sort, id");
}

export async function getPeaks(): Promise<Peak[]> {
  return query<Peak>("SELECT * FROM story_peaks ORDER BY sort, id");
}

export async function getStoryPhotos(): Promise<StoryPhoto[]> {
  return query<StoryPhoto>("SELECT * FROM story_photos ORDER BY sort, id");
}

export async function getEvents(upcomingOnly: boolean): Promise<EventItem[]> {
  return query<EventItem>(
    `SELECT id, to_char(starts_at AT TIME ZONE 'Europe/Belgrade','YYYY-MM-DD"T"HH24:MI') AS starts_at, title, description, poster, alt, kind
     FROM events ${upcomingOnly ? "WHERE starts_at >= now() - interval '6 hours'" : ""} ORDER BY starts_at`
  );
}

export async function getRituals(all = false): Promise<Ritual[]> {
  return query<Ritual>(`SELECT * FROM rituals ${all ? "" : "WHERE visible"} ORDER BY sort, id`);
}

export async function getTeam(all = false): Promise<TeamMember[]> {
  return query<TeamMember>(`SELECT * FROM team ${all ? "" : "WHERE visible"} ORDER BY sort, id`);
}

export async function getReviews(all = false): Promise<Review[]> {
  return query<Review>(`SELECT * FROM reviews ${all ? "" : "WHERE visible"} ORDER BY sort, id`);
}

export async function getRatings(all = false): Promise<Rating[]> {
  return query<Rating>(
    `SELECT id, platform, score::text AS score, review_count, to_char(checked_on,'YYYY-MM-DD') AS checked_on, source_url, note, visible, sort
     FROM ratings ${all ? "" : "WHERE visible"} ORDER BY sort, id`
  );
}

/** Everything the public site needs, in one round of parallel queries. */
export async function getSiteData() {
  const [settings, hours, closures, categories, items, gallery, peaks, storyPhotos, events, reviews, ratings, rituals, team] =
    await Promise.all([
      getSettings(),
      getHours(),
      getClosures(),
      getCategories(),
      getItems(),
      getGallery(),
      getPeaks(),
      getStoryPhotos(),
      getEvents(true),
      getReviews(),
      getRatings(),
      getRituals(),
      getTeam(),
    ]);
  const visibleCats = new Set(categories.map((c) => c.id));
  return {
    settings,
    hours,
    closures,
    categories,
    items: items.filter((i) => visibleCats.has(i.category_id)),
    gallery,
    peaks,
    storyPhotos,
    events,
    reviews,
    ratings,
    rituals,
    team,
  };
}
export type SiteData = Awaited<ReturnType<typeof getSiteData>>;
