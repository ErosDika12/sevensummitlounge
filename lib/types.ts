export type Lang = "sq" | "en";
export const LANGS: Lang[] = ["sq", "en"];
export type Bi = { sq: string; en: string };

export type ImageRef = { url: string; width: number; height: number; avif?: string };

export type Business = {
  name: string;
  phone: string;
  phoneE164: string;
  email: string;
  emailPublic: boolean;
  street: string;
  postalCode: string;
  city: Bi;
  country: Bi;
  plusCode: string;
  lat: number;
  lng: number;
  mapUrl: string;
  instagram: string;
  toursUrl: string;
  whatsapp: string;
  viber: string;
  priceRange: string;
  ownerEmail: string;
};

export type HomeContent = {
  heroEyebrow: Bi;
  heroTitle: Bi;
  heroSubtitle: Bi;
  storyLabel: Bi;
  storyTitle: Bi;
  storyBody: Bi;
  menuTitle: Bi;
  menuIntro: Bi;
  placeTitle: Bi;
  placeIntro: Bi;
  eventsTitle: Bi;
  reviewsTitle: Bi;
  reserveTitle: Bi;
  reserveIntro: Bi;
  reserveSuccess: Bi;
};

export type StoryPage = { title: Bi; intro: Bi; body: Bi; opening?: Bi };

/** A part of the venue shown as its own destination (Spaces section). `slot` picks photos from `npm run media`. */
export type Space = { slot: string; name: Bi; text: Bi; placeholder: Bi };
export type Spaces = { items: Space[] };

/** One highlighted block the owners switch on for a season or a night. Hidden unless active and titled. */
export type Seasonal = { active: boolean; label: Bi; title: Bi; text: Bi; image: ImageRef | null };

/** A real recurring offer (happy hour, weekend brunch, music night). */
export type Ritual = { id: number; title: Bi; schedule: Bi; description: Bi; visible: boolean; sort: number };

/** A person from the team. Shown on the site only when visible and a photo is set. */
export type TeamMember = { id: number; name: string; role: Bi; bio: Bi; photo: ImageRef | null; visible: boolean; sort: number };

export const EVENT_KINDS = ["music_live", "dj", "sport", "evening"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export const EVENT_KIND_LABEL: Record<EventKind, Bi> = {
  music_live: { sq: "Muzikë live", en: "Live music" },
  dj: { sq: "DJ", en: "DJ" },
  sport: { sq: "Sport", en: "Sport" },
  evening: { sq: "Mbrëmje", en: "Evening" },
};

export type HeroMedia = {
  image: ImageRef | null;
  alt: Bi;
  videoMp4: string;
  videoWebm: string;
  poster: ImageRef | null;
};

export type PageKey = "home" | "menu" | "story" | "privacy" | "terms";
export type SeoEntry = { title: Bi; description: Bi };
export type Seo = Record<PageKey, SeoEntry>;

export type LegalSection = { heading: Bi; body: Bi };
export type LegalPage = { updated: string; sections: LegalSection[] };
export type Legal = { privacy: LegalPage; terms: LegalPage };

export type Settings = {
  business: Business;
  home: HomeContent;
  story: StoryPage;
  hero: HeroMedia;
  seo: Seo;
  legal: Legal;
  ui?: Partial<Record<string, Bi>>;
  spaces?: Spaces;
  seasonal?: Seasonal;
};

export type Hours = { weekday: number; opens: string; closes: string; closed: boolean };
export type Closure = { id: number; date_from: string; date_to: string; note: Bi };

export type Category = { id: number; slug: string; name: Bi; icon: string; sort: number; visible: boolean };

export const ITEM_TAGS = ["vegetarian", "vegan", "spicy", "no_pork", "gluten_free", "signature", "breakfast", "light", "filling", "drink"] as const;
export type ItemTag = (typeof ITEM_TAGS)[number];
/** The 14 allergens EU and Kosovo food labelling rules name. */
export const ALLERGENS = [
  "gluten",
  "crustaceans",
  "eggs",
  "fish",
  "peanuts",
  "soy",
  "milk",
  "nuts",
  "celery",
  "mustard",
  "sesame",
  "sulphites",
  "lupin",
  "molluscs",
] as const;
export type Allergen = (typeof ALLERGENS)[number];
export const ALLERGEN_LABEL: Record<Allergen, { sq: string; en: string }> = {
  gluten: { sq: "Gluten", en: "Gluten" },
  crustaceans: { sq: "Krustace", en: "Crustaceans" },
  eggs: { sq: "Vezë", en: "Eggs" },
  fish: { sq: "Peshk", en: "Fish" },
  peanuts: { sq: "Kikirikë", en: "Peanuts" },
  soy: { sq: "Soje", en: "Soy" },
  milk: { sq: "Qumësht", en: "Milk" },
  nuts: { sq: "Arra", en: "Tree nuts" },
  celery: { sq: "Selino", en: "Celery" },
  mustard: { sq: "Mustardë", en: "Mustard" },
  sesame: { sq: "Susam", en: "Sesame" },
  sulphites: { sq: "Sulfite", en: "Sulphites" },
  lupin: { sq: "Lupinë", en: "Lupin" },
  molluscs: { sq: "Molusqe", en: "Molluscs" },
};
export const MEAL_TIMES = ["morning", "lunch", "evening"] as const;
export type MealTime = (typeof MEAL_TIMES)[number];

export type MenuItem = {
  id: number;
  category_id: number;
  name: Bi;
  description: Bi;
  price_cents: number | null;
  image: ImageRef | null;
  tags: ItemTag[];
  allergens: Allergen[];
  meal_times: MealTime[];
  sort: number;
  visible: boolean;
  sold_out: boolean;
  signature_order: number | null;
};

export type GalleryItem = { id: number; image: ImageRef; alt: Bi; grp: string; sort: number };
export type Peak = { id: number; peak: string; continent: Bi; height_m: number; year: number | null; sort: number };
export type StoryPhoto = { id: number; image: ImageRef; alt: Bi; caption: Bi; sort: number };
export type EventItem = { id: number; starts_at: string; title: Bi; description: Bi; poster: ImageRef | null; alt: Bi; kind: EventKind };
export type Review = {
  id: number;
  reviewer_name: string;
  platform: string;
  review_month: string;
  rating: number;
  text: string;
  source_url: string;
  visible: boolean;
  sort: number;
};
export type Rating = {
  id: number;
  platform: string;
  score: string;
  review_count: number;
  checked_on: string;
  source_url: string;
  note: Bi;
  visible: boolean;
  sort: number;
};
export type Reservation = {
  id: number;
  name: string;
  phone: string;
  res_date: string;
  res_time: string;
  guests: number;
  note: string;
  lang: Lang;
  status: "new" | "confirmed" | "declined";
  created_at: string;
};

/** Values the owner still has to provide start with this marker and are never rendered publicly. */
export const PLACEHOLDER_PREFIX = "[PLACEHOLDER:";
export function filled(v: string | null | undefined): v is string {
  return typeof v === "string" && v.trim() !== "" && !v.trim().startsWith(PLACEHOLDER_PREFIX);
}
