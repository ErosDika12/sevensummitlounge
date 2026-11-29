import type { Metadata, Viewport } from "next";
import { Inter, Young_Serif } from "next/font/google";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import "../site.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ActionBar } from "@/components/ActionBar";
import { RevealObserver } from "@/components/client";
import { isLang } from "@/lib/i18n";
import { restaurantJsonLd } from "@/lib/seo";
import { loadSite, uiFor } from "@/lib/site";

// Young Serif: one weight, warm and a little old-fashioned, like a painted sign. "latin" covers ë and ç.
// "optional": the headline paints at once (good LCP); the font is cached for every later page view.
const display = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-fraunces", display: "optional" });
// Body text font is not on the critical path for the headline, so it is not preloaded.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });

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

export const viewport: Viewport = { themeColor: "#1E3B39", width: "device-width", initialScale: 1 };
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
    <html lang={lang} className={`${display.variable} ${inter.variable}`} suppressHydrationWarning>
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
