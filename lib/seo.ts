import type { Metadata } from "next";
import { SITE_URL, href, tr } from "./i18n";
import type { Hours, Lang, PageKey, Settings } from "./types";
import { filled } from "./types";

const PATHS: Record<PageKey, string> = { home: "/", menu: "/menu", story: "/story", privacy: "/privacy", terms: "/terms" };

export function pageMetadata(settings: Settings, page: PageKey, lang: Lang): Metadata {
  const seo = settings.seo[page];
  const path = PATHS[page];
  const title = tr(seo.title, lang);
  const description = tr(seo.description, lang);
  const og = `/og?page=${page}&lang=${lang}`;
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    alternates: {
      canonical: href(lang, path),
      languages: { sq: href("sq", path), en: href("en", path), "x-default": href("sq", path) },
    },
    openGraph: {
      type: "website",
      siteName: "Seven Summits Lounge",
      title,
      description,
      url: href(lang, path),
      locale: lang === "sq" ? "sq_AL" : "en_GB",
      alternateLocale: lang === "sq" ? "en_GB" : "sq_AL",
      images: [{ url: og, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

const DAY_IDS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** schema.org Restaurant, built from the same content/*.json data the pages show. */
export function restaurantJsonLd(settings: Settings, hours: Hours[], lang: Lang) {
  const b = settings.business;
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${SITE_URL}/#restaurant`,
    name: b.name,
    url: `${SITE_URL}${href(lang, "/")}`,
    telephone: b.phoneE164,
    ...(b.emailPublic && filled(b.email) ? { email: b.email } : {}),
    priceRange: b.priceRange,
    servesCuisine: ["Breakfast", "Pizza", "Pasta", "Risotto"],
    acceptsReservations: true,
    menu: `${SITE_URL}${href(lang, "/menu")}`,
    hasMenu: `${SITE_URL}${href(lang, "/menu")}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: b.street,
      postalCode: b.postalCode,
      addressLocality: tr(b.city, "sq"),
      addressCountry: "XK",
    },
    geo: { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lng },
    hasMap: b.mapUrl,
    openingHoursSpecification: hours
      .filter((h) => !h.closed)
      .map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAY_IDS[h.weekday], opens: h.opens, closes: h.closes })),
    sameAs: [b.instagram, "https://www.tripadvisor.com/Restaurant_Review-g737141-d33255359-Reviews-Seven_Summits_Lounge-Peje.html"],
    ...(settings.hero.image ? { image: settings.hero.image.url.startsWith("http") ? settings.hero.image.url : `${SITE_URL}${settings.hero.image.url}` } : {}),
  };
}
