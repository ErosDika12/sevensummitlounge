import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { MenuBrowser } from "@/components/MenuBrowser";
import { FindYourTableLazy as FindYourTable } from "@/components/FindYourTableLazy";
import { hasTaggedItems } from "@/lib/fyt";
import { href, isLang, tr } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { loadSite, uiFor } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/menu">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMetadata((await loadSite()).settings, "menu", lang);
}

export default async function MenuPage({ params }: PageProps<"/[lang]/menu">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = await loadSite();
  const t = uiFor(d.settings.ui, lang);
  return (
    <>
      <header className="wrap pagehead">
        <p className="label">
          <span>Seven Summits Lounge</span>
        </p>
        <h1 className="h1">{t.navMenu}</h1>
        <p className="lead">{tr(d.settings.home.menuIntro, lang)}</p>
      </header>
      {d.items.length ? (
        <MenuBrowser categories={d.categories} items={d.items} lang={lang} t={t} />
      ) : (
        <div className="wrap empty" style={{ paddingBottom: 120 }}>
          <LayoutGrid size={32} strokeWidth={1.5} aria-hidden="true" />
          <p className="lead">{t.menuComing}</p>
        </div>
      )}
      {hasTaggedItems(d.items) ? (
        <section className="section section--paper" aria-label={t.fytTitle}>
          <div className="wrap">
            <FindYourTable items={d.items} hours={d.hours} closures={d.closures} lang={lang} t={t} reserveHref={href(lang, "/")} />
          </div>
        </section>
      ) : null}
    </>
  );
}
