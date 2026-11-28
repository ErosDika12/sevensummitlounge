import { ImageResponse } from "next/og";
import { getSettings } from "@/lib/content";
import { isLang, tr } from "@/lib/i18n";
import type { PageKey } from "@/lib/types";

export const runtime = "nodejs";
const PAGES: PageKey[] = ["home", "menu", "story", "privacy", "terms"];

/** Open Graph image per page and language: navy, logo mark, page title. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const page = (PAGES.includes(url.searchParams.get("page") as PageKey) ? url.searchParams.get("page") : "home") as PageKey;
  const langParam = url.searchParams.get("lang") ?? "sq";
  const lang = isLang(langParam) ? langParam : "sq";
  const settings = await getSettings();
  const title = page === "home" ? tr(settings.home.heroTitle, lang) : tr(settings.seo[page].title, lang).split(" | ")[0];
  const sub = page === "home" ? tr(settings.home.heroSubtitle, lang) : tr(settings.seo[page].description, lang);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0E2A47", color: "#F5F2EC", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="31" fill="#0E2A47" stroke="#F5F2EC" strokeWidth="1" />
            <path d="M10 40 L19 30 L23 34 L30 24 L35 30 L40 21 L46 31 L50 27 L55 36" fill="none" stroke="#F5F2EC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ fontSize: 30, letterSpacing: 1 }}>seven summits lounge</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 68, lineHeight: 1.08, maxWidth: 980 }}>{title}</div>
          <div style={{ fontSize: 28, lineHeight: 1.4, color: "#E4DED4", maxWidth: 960 }}>{sub}</div>
        </div>
        <svg width="1056" height="60" viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path d="M0 112 L150 70 L230 92 L360 46 L450 80 L560 30 L660 74 L760 52 L880 88 L990 40 L1080 70 L1180 8 L1290 64 L1440 96" fill="none" stroke="#B9B1A4" strokeWidth="3" />
        </svg>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } }
  );
}
