import "server-only";
import { ALLERGENS, EVENT_KINDS, ITEM_TAGS, MEAL_TIMES } from "./types";

/**
 * Whitelist of every table and column the admin may write. Generic CRUD
 * routes refuse anything not listed here, and every value is validated
 * and cast before it reaches SQL (always as a bound parameter).
 */
type Kind =
  | "text"
  | "int"
  | "intnull"
  | "num"
  | "bool"
  | "bi"
  | "bireq"
  | "image"
  | "imagenull"
  | "tags"
  | "allergens"
  | "eventkind"
  | "meals"
  | "date"
  | "localts"
  | "status";

export type TableDef = { columns: Record<string, Kind>; required: string[]; sortable: boolean; trash: boolean; insertable: boolean };

export const TABLES: Record<string, TableDef> = {
  menu_categories: {
    columns: { slug: "text", name: "bireq", icon: "text", sort: "int", visible: "bool" },
    required: ["slug", "name"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  menu_items: {
    columns: {
      category_id: "int",
      name: "bireq",
      description: "bi",
      price_cents: "intnull",
      image: "imagenull",
      tags: "tags",
      allergens: "allergens",
      meal_times: "meals",
      sort: "int",
      visible: "bool",
      sold_out: "bool",
      signature_order: "intnull",
    },
    required: ["category_id", "name"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  gallery: {
    columns: { image: "image", alt: "bireq", grp: "text", sort: "int" },
    required: ["image", "alt"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  story_peaks: {
    columns: { peak: "text", continent: "bireq", height_m: "int", year: "intnull", sort: "int" },
    required: ["peak", "continent", "height_m"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  story_photos: {
    columns: { image: "image", alt: "bireq", caption: "bi", sort: "int" },
    required: ["image", "alt"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  events: {
    columns: { starts_at: "localts", title: "bireq", description: "bi", poster: "imagenull", alt: "bi", kind: "eventkind" },
    required: ["starts_at", "title"],
    sortable: false,
    trash: true,
    insertable: true,
  },
  rituals: {
    columns: { title: "bireq", schedule: "bi", description: "bi", visible: "bool", sort: "int" },
    required: ["title"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  team: {
    columns: { name: "text", role: "bi", bio: "bi", photo: "imagenull", visible: "bool", sort: "int" },
    required: ["name"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  reviews: {
    columns: {
      reviewer_name: "text",
      platform: "text",
      review_month: "text",
      rating: "int",
      text: "text",
      source_url: "text",
      visible: "bool",
      sort: "int",
    },
    required: ["reviewer_name", "platform", "review_month", "rating", "text"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  ratings: {
    columns: {
      platform: "text",
      score: "num",
      review_count: "int",
      checked_on: "date",
      source_url: "text",
      note: "bi",
      visible: "bool",
      sort: "int",
    },
    required: ["platform", "score", "review_count", "checked_on"],
    sortable: true,
    trash: true,
    insertable: true,
  },
  closures: {
    columns: { date_from: "date", date_to: "date", note: "bi" },
    required: ["date_from", "date_to"],
    sortable: false,
    trash: true,
    insertable: true,
  },
  reservations: {
    columns: { status: "status" },
    required: [],
    sortable: false,
    trash: true,
    insertable: false,
  },
};

export class ValidationError extends Error {}

const isBi = (v: unknown): v is { sq: string; en: string } =>
  !!v && typeof v === "object" && typeof (v as Record<string, unknown>).sq === "string" && typeof (v as Record<string, unknown>).en === "string";

const isImage = (v: unknown) =>
  !!v &&
  typeof v === "object" &&
  typeof (v as Record<string, unknown>).url === "string" &&
  /^(\/uploads\/|https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/)/.test(String((v as Record<string, unknown>).url));

/** Returns [sqlPlaceholderExpression, boundValue]. */
export function castValue(column: string, kind: Kind, v: unknown, n: number): [string, unknown] {
  const fail = (msg: string) => {
    throw new ValidationError(`${column}: ${msg}`);
  };
  switch (kind) {
    case "text":
      if (typeof v !== "string") fail("must be text");
      if ((v as string).length > 5000) fail("too long");
      return [`$${n}`, (v as string).trim()];
    case "int":
      if (!Number.isInteger(v)) fail("must be a whole number");
      return [`$${n}`, v];
    case "intnull":
      if (v !== null && !Number.isInteger(v)) fail("must be a whole number or empty");
      return [`$${n}`, v];
    case "num":
      if (typeof v !== "number" || !Number.isFinite(v)) fail("must be a number");
      return [`$${n}`, v];
    case "bool":
      if (typeof v !== "boolean") fail("must be true or false");
      return [`$${n}`, v];
    case "bi":
    case "bireq": {
      if (!isBi(v)) fail("needs Albanian and English text");
      const b = v as { sq: string; en: string };
      if (kind === "bireq" && (!b.sq.trim() || !b.en.trim())) fail("Albanian and English are both required");
      return [`$${n}::jsonb`, JSON.stringify({ sq: b.sq.trim(), en: b.en.trim() })];
    }
    case "image":
    case "imagenull":
      if (v === null && kind === "imagenull") return [`$${n}::jsonb`, null];
      if (!isImage(v)) fail("invalid image");
      return [`$${n}::jsonb`, JSON.stringify(v)];
    case "tags":
      if (!Array.isArray(v) || !v.every((t) => (ITEM_TAGS as readonly string[]).includes(t))) fail("unknown tag");
      return [`$${n}::text[]`, v];
    case "eventkind":
      if (typeof v !== "string" || !(EVENT_KINDS as readonly string[]).includes(v)) fail("unknown event type");
      return [`$${n}`, v];
    case "allergens":
      if (!Array.isArray(v) || !v.every((t) => (ALLERGENS as readonly string[]).includes(t))) fail("unknown allergen");
      return [`$${n}::text[]`, v];
    case "meals":
      if (!Array.isArray(v) || !v.every((t) => (MEAL_TIMES as readonly string[]).includes(t))) fail("unknown time");
      return [`$${n}::text[]`, v];
    case "date":
      if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) fail("must be a date");
      return [`$${n}::date`, v];
    case "localts":
      if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) fail("must be a date and time");
      return [`($${n}::timestamp AT TIME ZONE 'Europe/Belgrade')`, v];
    case "status":
      if (!["new", "confirmed", "declined"].includes(String(v))) fail("unknown status");
      return [`$${n}`, v];
  }
}
