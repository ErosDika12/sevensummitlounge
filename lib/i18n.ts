import type { Bi, Lang } from "./types";
import { MONTHS } from "./ui-strings";

export const tr = (b: Bi | undefined | null, lang: Lang) => (b ? b[lang] || "" : "");

/** Albanian lives at "/", English at "/en". */
export function href(lang: Lang, path = "/"): string {
  if (lang === "sq") return path;
  return path === "/" ? "/en" : `/en${path}`;
}

export function isLang(v: string): v is Lang {
  return v === "sq" || v === "en";
}

// Set SITE_URL to the custom domain once it is connected (MISSING_CONTENT.md).
export const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

export function formatPrice(cents: number | null, lang: Lang): string {
  if (cents === null) return "";
  const v = (cents / 100).toFixed(2);
  return lang === "sq" ? `${v.replace(".", ",")} €` : `€${v}`;
}

/** "2026-11" -> "nëntor 2026" / "November 2026" */
export function formatMonth(ym: string, lang: Lang): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return `${MONTHS[m - 1][lang]} ${y}`;
}

/** "2026-11-28" -> "28 nëntor 2026" / "28 November 2026" */
export function formatDate(ymd: string, lang: Lang): string {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  return `${d} ${MONTHS[m - 1][lang]} ${y}`;
}

export const formatMeters = (n: number, lang: Lang) =>
  `${n.toLocaleString(lang === "sq" ? "de-DE" : "en-GB")} m`;
