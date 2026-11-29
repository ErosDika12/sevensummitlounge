import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeSections } from "@/components/Home";
import { isLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { loadSite, uiFor } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMetadata((await loadSite()).settings, "home", lang);
}

/** Home: the candle table, the kitchen, the spaces, the climb, the team, the evenings, a table and the way in. */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = await loadSite();
  const t = uiFor(d.settings.ui, lang);
  return (
    <div className="home">
      <HomeSections d={d} lang={lang} t={t} />
    </div>
  );
}
