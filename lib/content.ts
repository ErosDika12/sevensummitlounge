import "server-only";
import menuFile from "@/content/menu.json";
import eventsFile from "@/content/events.json";
import siteFile from "@/content/site.json";
import manifest from "./media-manifest.json";
import type {
  Allergen,
  Bi,
  Category,
  Closure,
  EventItem,
  EventKind,
  GalleryItem,
  Hours,
  ImageRef,
  ItemTag,
  MealTime,
  MenuItem,
  Peak,
  Rating,
  Review,
  Ritual,
  Settings,
  StoryPhoto,
  TeamMember,
} from "./types";

/**
 * All site content comes from content/*.json (edited by hand, see README.md).
 * The rules below decide what is public; everything else just reshapes the files into the types the pages use.
 */

/** A dish as written in content/menu.json. */
export type DishFile = {
  name: Bi;
  description: Bi;
  price: number | null;
  allergens: string[];
  allergensConfirmed: boolean;
  visible: boolean;
  soldOut: boolean;
  photo: string | null;
  photoAlt: Bi | null;
  tags: string[];
  mealTimes: string[];
  signatureOrder: number | null;
};

/** Should this dish appear on the public menu? */
export function isDishShown(dish: DishFile): boolean {
  // Both switches must be on, and a name still marked "[CHECK]" is never public (guards a half-edited file).
  // Sold-out dishes and dishes without a price still show: the menu greys them out or leaves the price off.
  const unchecked = [dish.name.sq, dish.name.en].some((n) => n.includes("[CHECK]"));
  return dish.visible === true && dish.allergensConfirmed === true && !unchecked;
}

const photos = manifest.photos as { src: string; width: number; height: number }[];

/** Turns "/media/web/food-risotto-2000.webp" into an image with its real size from the media manifest. */
function image(path: string | null): ImageRef | null {
  if (!path) return null;
  const p = photos.find((x) => path.startsWith(x.src));
  return { url: path, width: p?.width ?? 1600, height: p?.height ?? 2000 };
}

const byOrder = <T extends { sort: number }>(list: T[]) => [...list].sort((a, b) => a.sort - b.sort);
/** The files have no ids; components use them as list keys, so number the rows in file order. */
const withIds = <T,>(list: T[]) => list.map((x, i) => ({ ...x, id: i + 1 }));

function loadMenu() {
  const categories: Category[] = [];
  const items: MenuItem[] = [];
  menuFile.categories.forEach((c, ci) => {
    if (!c.visible) return;
    const category_id = ci + 1;
    categories.push({ id: category_id, slug: c.slug, name: c.name, icon: c.icon, sort: ci, visible: true });
    (c.dishes as DishFile[]).forEach((d, di) => {
      if (!isDishShown(d)) return;
      items.push({
        id: category_id * 1000 + di,
        category_id,
        name: d.name,
        description: d.description,
        price_cents: d.price == null ? null : Math.round(d.price * 100),
        image: image(d.photo),
        tags: d.tags as ItemTag[],
        allergens: d.allergens as Allergen[],
        meal_times: d.mealTimes as MealTime[],
        sort: di,
        visible: true,
        sold_out: d.soldOut,
        signature_order: d.signatureOrder,
      });
    });
  });
  return { categories, items };
}

/** Events from content/events.json, oldest first. Past ones are also hidden in the browser (EventsList, isListed). */
function loadEvents(): EventItem[] {
  type EventFile = { title: Bi; date: string; time: string; type: EventKind; description?: Bi; poster?: string | null; posterAlt?: Bi };
  const empty = { sq: "", en: "" };
  return (eventsFile.events as EventFile[])
    .map((e, i) => ({
      id: i + 1,
      starts_at: `${e.date}T${e.time}`,
      title: e.title,
      description: e.description ?? empty,
      poster: image(e.poster ?? null),
      alt: e.posterAlt ?? e.title,
      kind: e.type,
    }))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

export async function getSettings(): Promise<Settings> {
  const s = siteFile;
  return ({ business: s.business, home: s.home, story: s.story, hero: s.hero, seo: s.seo, legal: s.legal, spaces: { items: s.spaces }, seasonal: s.seasonal }) as unknown as Settings;
}

/** Everything the public site needs. Same shape as before, now read from content/*.json at build time. */
export async function getSiteData() {
  const s = siteFile;
  const settings = await getSettings();
  const { categories, items } = loadMenu();
  return {
    settings,
    hours: s.hours as Hours[],
    closures: withIds(s.closures) as unknown as Closure[],
    categories,
    items,
    gallery: withIds(s.gallery) as unknown as GalleryItem[],
    peaks: byOrder(withIds(s.peaks) as Peak[]),
    storyPhotos: withIds(s.storyPhotos) as unknown as StoryPhoto[],
    events: loadEvents(),
    reviews: byOrder((withIds(s.reviews) as Review[]).filter((r) => r.visible)),
    ratings: byOrder((withIds(s.ratings) as Rating[]).filter((r) => r.visible)),
    rituals: byOrder((withIds(s.rituals) as unknown as Ritual[]).filter((r) => r.visible)),
    team: byOrder((withIds(s.team) as unknown as TeamMember[]).filter((t) => t.visible)),
  };
}
export type SiteData = Awaited<ReturnType<typeof getSiteData>>;
