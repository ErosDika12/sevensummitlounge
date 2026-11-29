import type { Statement } from "./migrations";
import { FACTS } from "@/lib/facts";
import type { Allergen } from "@/lib/types";

/**
 * Migration 003 (v3 redesign). Facts from docs/research.md.
 * - Allergens on menu items (EU 14).
 * - Researched dish names imported HIDDEN, no prices, marked [CHECK]. Allergens are a draft
 *   for the owner to confirm before turning an item on.
 * - All menu categories hidden: the public menu appears only when the owner turns one on.
 * - Real climb order and years (Wikipedia, Mrika Nikçi).
 * - Retyped review quotes hidden: reviews are shown only as links to Google and TripAdvisor.
 * - Street number and closing time from lib/facts.ts.
 */

const TRIPADVISOR_URL =
  "https://www.tripadvisor.com/Restaurant_Review-g737141-d33255359-Reviews-Seven_Summits_Lounge-Peje.html";

// [category slug, sq, en, draft allergens]
const items: [string, string, string, Allergen[]][] = [
  ["breakfast", "Vezë poshé me avokado", "Poached eggs with avocado", ["eggs"]],
  ["breakfast", "Bukë franceze", "French toast", ["gluten", "eggs", "milk"]],
  ["breakfast", "Granola me kos grek", "Granola with Greek yogurt", ["gluten", "milk"]],
  ["breakfast", "Pankekë", "Pancakes", ["gluten", "eggs", "milk"]],
  ["breakfast", "Llokuma", "Llokuma", ["gluten"]],
  ["salads", "Sallatë me pulë", "Chicken salad", []],
  ["pasta-risotto", "Rizoto", "Risotto", ["milk"]],
  ["pasta-risotto", "Pasta arrabbiata", "Pasta arrabbiata", ["gluten"]],
  ["pizza", "Pica", "Pizza", ["gluten", "milk"]],
  ["mains", "Pulë me oriz dhe speca", "Chicken with rice and peppers", []],
  ["mains", "Oriz i skuqur me kërpudha", "Mushroom fried rice", []],
  ["mains", "Filet américain", "Filet américain", ["eggs", "mustard"]],
  ["starters", "Goca deti", "Oysters", ["molluscs"]],
  ["mains", "Fruta deti", "Seafood", ["crustaceans", "molluscs"]],
  ["desserts", "Mus me çokollatë", "Chocolate mousse", ["eggs", "milk"]],
  ["desserts", "Bakllava", "Baklava", ["gluten", "nuts"]],
  ["coffee-tea", "Kafe", "Coffee", []],
  ["cocktails", "Mojito me luleshtrydhe", "Strawberry mojito", []],
  ["beer-wine", "Birra Peja e rubinetit", "Peja draught beer", ["gluten"]],
];

// Climb order and year, Wikipedia (Mrika Nikçi). Last summit: Carstensz Pyramid, 15 Aug 2019.
const peaks: [string, number][] = [
  ["Kilimanjaro", 2018],
  ["Vinson", 2018],
  ["Aconcagua", 2019],
  ["Everest", 2019],
  ["Denali", 2019],
  ["Elbrus", 2019],
  ["Carstensz Pyramid", 2019],
];

const j = (v: unknown) => JSON.stringify(v);

export const V3_STATEMENTS: Statement[] = [
  { sql: "ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS allergens TEXT[] NOT NULL DEFAULT '{}'" },
  { sql: "UPDATE menu_categories SET visible = false" },
  ...items.map(([slug, sq, en, allergens], i) => ({
    sql: `INSERT INTO menu_items (category_id, name, allergens, visible, sort)
          SELECT c.id, $2::jsonb, $3::text[], false, $4 FROM menu_categories c
          WHERE c.slug = $1 AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = $2::jsonb)`,
    params: [slug, j({ sq: `${sq} [CHECK]`, en: `${en} [CHECK]` }), allergens, 100 + i],
  })),
  ...peaks.map(([peak, year], i) => ({
    sql: "UPDATE story_peaks SET year = $2, sort = $3 WHERE peak = $1",
    params: [peak, year, i],
  })),
  { sql: "UPDATE reviews SET visible = false" },
  { sql: "UPDATE ratings SET source_url = $1 WHERE platform = 'TripAdvisor'", params: [TRIPADVISOR_URL] },
  { sql: "UPDATE opening_hours SET closes = $1 WHERE NOT closed", params: [FACTS.closes] },
  {
    sql: "UPDATE settings SET value = jsonb_set(value, '{street}', to_jsonb($1::text)) WHERE key = 'business'",
    params: [FACTS.street],
  },
  {
    sql: "UPDATE settings SET value = jsonb_set(value, '{heroTitle}', $1::jsonb) WHERE key = 'home'",
    params: [j({ sq: "Restorant dhe lounge buzë Lumbardhit, në Pejë.", en: "Restaurant and lounge on the Lumbardhi river, Peja." })],
  },
];
