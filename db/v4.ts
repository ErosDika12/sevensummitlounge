import type { Statement } from "./migrations";
import type { Seasonal, Spaces } from "@/lib/types";

/**
 * Migration 004 (v4 redesign).
 * - rituals: real recurring offers, empty until the owners add one.
 * - events.kind: type tag on event cards.
 * - spaces: the three parts of the venue confirmed in docs/research.md (terrace, riverside, interior).
 * - seasonal: one highlighted block, off by default.
 * - Hero line B; /story opening line C (both chosen by the user).
 * - Real photos on the three hidden dishes they clearly show (pizza, risotto, coffee). Dishes stay hidden.
 */

const bi = (sq: string, en: string) => ({ sq, en });

const spaces: Spaces = {
  items: [
    {
      slot: "terrace",
      name: bi("TARACA", "THE TERRACE"),
      text: bi(
        "Tavolina në diell dhe mure xhami. Kur bie ftohtë, xhami e mban ngrohtë.",
        "Tables in the sun and walls of glass. When it turns cold, the glass keeps it warm."
      ),
      placeholder: bi("Foto: taraca me mure xhami", "Photo: the glass terrace"),
    },
    {
      slot: "riverside",
      name: bi("BUZË LUMIT", "BY THE RIVER"),
      text: bi("Lumbardhi kalon pranë. Kafeja pihet ngadalë me zhurmën e ujit.", "The Lumbardhi runs alongside. Coffee goes slower to the sound of water."),
      placeholder: bi("Foto: lumi pranë taracës", "Photo: the river by the terrace"),
    },
    {
      slot: "interior",
      name: bi("BRENDA", "INSIDE"),
      text: bi("Dru masiv, qirinj dhe pajisjet e ekspeditave në mure.", "Solid wood, candles and the expedition gear on the walls."),
      placeholder: bi("Foto: salla brenda", "Photo: the room inside"),
    },
  ],
};

const seasonal: Seasonal = { active: false, label: bi("", ""), title: bi("", ""), text: bi("", ""), image: null };

const j = (v: unknown) => JSON.stringify(v);
const img = (name: string, h: number) => j({ url: `/media/web/${name}-2000.webp`, width: 2000, height: h });

export const V4_STATEMENTS: Statement[] = [
  {
    sql: `CREATE TABLE IF NOT EXISTS rituals (
      id SERIAL PRIMARY KEY,
      title JSONB NOT NULL,
      schedule JSONB NOT NULL DEFAULT '{"sq":"","en":""}',
      description JSONB NOT NULL DEFAULT '{"sq":"","en":""}',
      visible BOOLEAN NOT NULL DEFAULT true,
      sort INT NOT NULL DEFAULT 0
    )`,
  },
  { sql: "ALTER TABLE events ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'evening'" },
  { sql: "INSERT INTO settings (key, value) VALUES ('spaces', $1::jsonb) ON CONFLICT (key) DO NOTHING", params: [j(spaces)] },
  { sql: "INSERT INTO settings (key, value) VALUES ('seasonal', $1::jsonb) ON CONFLICT (key) DO NOTHING", params: [j(seasonal)] },
  {
    sql: "UPDATE settings SET value = jsonb_set(value, '{heroTitle}', $1::jsonb) WHERE key = 'home'",
    params: [j(bi("Lumbardhi rrjedh pranë xhamit. Tavolinën e zgjidhni ju.", "The Lumbardhi flows past the glass. You choose the table."))],
  },
  {
    sql: "UPDATE settings SET value = jsonb_set(value, '{opening}', $1::jsonb) WHERE key = 'story'",
    params: [j(bi("Nga Peja në shtatë maja, e pastaj kthim te lumi.", "From Peja to seven summits, and then back to the river."))],
  },
  { sql: "UPDATE menu_items SET image = $1::jsonb WHERE name->>'en' = 'Pizza [CHECK]' AND image IS NULL", params: [img("food-pizza", 2354)] },
  { sql: "UPDATE menu_items SET image = $1::jsonb WHERE name->>'en' = 'Risotto [CHECK]' AND image IS NULL", params: [img("food-risotto", 2177)] },
  { sql: "UPDATE menu_items SET image = $1::jsonb WHERE name->>'en' = 'Coffee [CHECK]' AND image IS NULL", params: [img("food-coffee", 2164)] },
];
