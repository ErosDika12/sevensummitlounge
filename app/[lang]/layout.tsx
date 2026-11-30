import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import "../site.css";
import "@/components/card.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ActionBar } from "@/components/ActionBar";
import { RevealObserver } from "@/components/client";
import { MotionReveal } from "@/components/MotionReveal";
import { isLang } from "@/lib/i18n";
import { restaurantJsonLd } from "@/lib/seo";
import { loadSite, uiFor } from "@/lib/site";

// v7: one sans family. Barlow Condensed 700 for headings (confident, a little condensed),
// Barlow for body. "latin" covers ë and ç. Headings use "optional" so the hero line paints at once.
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-head", display: "optional" });
const body = Barlow({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = { themeColor: "#14213A", width: "device-width", initialScale: 1 };
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: "sq" }, { lang: "en" }];
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { settings, hours } = await loadSite();
  const t = uiFor(settings.ui, lang);
  const preview = (await draftMode()).isEnabled;
  const jsonLd = JSON.stringify(restaurantJsonLd(settings, hours, lang)).replace(/</g, "\\u003c");

  return (
    <html lang={lang} className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      </head>
      <body>
        <a href="#main" className="skip">
          {t.skipToContent}
        </a>
        <Header lang={lang} t={t} phone={settings.business.phone} phoneE164={settings.business.phoneE164} />
        <main id="main">{children}</main>
        <Footer b={settings.business} hours={hours} lang={lang} t={t} />
        <ActionBar b={settings.business} lang={lang} t={t} />
        <RevealObserver />
        <MotionReveal />
        {preview ? (
          <div className="previewbar" role="status">
            {t.previewOn}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- API route, needs a full navigation */}
            <a className="btn btn--light" style={{ minHeight: 36 }} href="/api/admin/preview?off=1">
              {t.previewExit}
            </a>
          </div>
        ) : null}
        {/* Turn on after enabling Web Analytics in the Vercel project, otherwise the script 404s. */}
        {process.env.ENABLE_VERCEL_ANALYTICS === "1" ? <Analytics /> : null}
      </body>
    </html>
  );
}
