import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Evenings, FindYourTableSection, Hero, MenuPreview, Reserve, Rituals, Seasonal, Spaces, Story } from "@/components/Sections";
import { isLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { loadSite, uiFor } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMetadata((await loadSite()).settings, "home", lang);
}

/** Home: the river, the climb, the spaces, the kitchen, then the week, the season, the nights and a table. */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = await loadSite();
  const t = uiFor(d.settings.ui, lang);
  const p = { d, lang, t };
  return (
    <>
      <Hero {...p} />
      <Story {...p} />
      <Spaces {...p} />
      <MenuPreview {...p} />
      <FindYourTableSection {...p} />
      <Rituals {...p} />
      <Seasonal {...p} />
      <Evenings {...p} />
      <Reserve {...p} />
    </>
  );
}
