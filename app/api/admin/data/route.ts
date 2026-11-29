import { adminRoute, json } from "@/lib/api";
import {
  getCategories,
  getClosures,
  getEvents,
  getGallery,
  getHours,
  getItems,
  getPeaks,
  getRatings,
  getReviews,
  getRituals,
  getSettings,
  getStoryPhotos,
  getTeam,
} from "@/lib/content";
import { query } from "@/lib/db";

export const GET = adminRoute(async (_req, _ctx, admin) => {
  // Privacy policy: reservations are kept 90 days after the reservation date.
  await query("DELETE FROM reservations WHERE res_date < current_date - 90");
  await query("DELETE FROM trash WHERE deleted_at < now() - interval '30 days'");
  const [settings, hours, closures, categories, items, gallery, peaks, storyPhotos, events, reviews, ratings, reservations, rituals, team] =
    await Promise.all([
      getSettings(),
      getHours(),
      getClosures(),
      getCategories(true),
      getItems(true),
      getGallery(),
      getPeaks(),
      getStoryPhotos(),
      getEvents(false),
      getReviews(true),
      getRatings(true),
      query(
        `SELECT id, name, phone, to_char(res_date,'YYYY-MM-DD') AS res_date, res_time, guests, note, lang, status,
                to_char(created_at AT TIME ZONE 'Europe/Belgrade','YYYY-MM-DD HH24:MI') AS created_at
         FROM reservations ORDER BY (status = 'new') DESC, res_date DESC, res_time DESC LIMIT 300`
      ),
      getRituals(true),
      getTeam(true),
    ]);
  return json({
    admin: admin.email,
    settings,
    hours,
    closures,
    categories,
    items,
    gallery,
    peaks,
    storyPhotos,
    events,
    reviews,
    ratings,
    reservations,
    rituals,
    team,
  });
});
