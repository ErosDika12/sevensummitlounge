import type { MetadataRoute } from "next";
import { SITE_URL, href } from "@/lib/i18n";

const PATHS = ["/", "/menu", "/story", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap((p) =>
    (["sq", "en"] as const).map((lang) => ({
      url: `${SITE_URL}${href(lang, p)}`,
      changeFrequency: p === "/" || p === "/menu" ? ("weekly" as const) : ("yearly" as const),
      priority: p === "/" ? 1 : p === "/menu" ? 0.8 : 0.4,
      alternates: { languages: { sq: `${SITE_URL}${href("sq", p)}`, en: `${SITE_URL}${href("en", p)}` } },
    }))
  );
}
