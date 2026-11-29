import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AltitudeIndicator,
  Evenings,
  FindYourTableSection,
  Hero,
  MenuPreview,
  PullQuote,
  Place,
  Reserve,
  Reviews,
  Story,
} from "@/components/Sections";
import { isLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { loadSite, uiFor } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMetadata((await loadSite()).settings, "home", lang);
}

/** "The Ascent": one climb from base camp (hero) to the summit (reservation). */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = await loadSite();
  const t = uiFor(d.settings.ui, lang);
  const p = { d, lang, t };
  return (
    <>
      <AltitudeIndicator label={t.altitude} lang={lang} />
      <Hero {...p} />
      <Story {...p} />
      <PullQuote {...p} />
      <MenuPreview {...p} />
      <FindYourTableSection {...p} />
      <Place {...p} />
      <Evenings {...p} />
      <Reviews {...p} />
      <Reserve {...p} />
    </>
  );
}
