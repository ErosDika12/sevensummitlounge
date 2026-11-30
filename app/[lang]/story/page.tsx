import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Facts, Peaks } from "@/components/Sections";
import { SummitClimb } from "@/components/SummitClimb";
import { href, isLang, tr } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { loadSite, uiFor } from "@/lib/site";
import { filled } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[lang]/story">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return pageMetadata((await loadSite()).settings, "story", lang);
}

export default async function StoryPage({ params }: PageProps<"/[lang]/story">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = await loadSite();
  const t = uiFor(d.settings.ui, lang);
  const s = d.settings.story;
  // Until Arianit and Mrika send the full text, use the verified short version from the homepage.
  const body = filled(tr(s.body, lang)) ? tr(s.body, lang) : tr(d.settings.home.storyBody, lang);
  const paras = body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const opening = s.opening ? tr(s.opening, lang) : tr(s.title, lang);

  return (
    <>
      <section className="section section--dark on-dark">
        <div className="wrap">
          <p className="label">
            <span>{tr(s.title, lang)}</span>
          </p>
          <h1 className="h1" style={{ maxWidth: "18ch" }}>
            {opening}
          </h1>
          <p className="lead" style={{ marginTop: 24 }}>
            {tr(s.intro, lang)}
          </p>
          <Facts lang={lang} t={t} />
          <Peaks d={d} lang={lang} t={t} level={2} />
        </div>
      </section>

      <SummitClimb peaks={d.peaks} lang={lang} showStoryLink={false} id="story-climb" />

      <section className="section section--paper" aria-label={t.navStory}>
        <div className="wrap chapters">
          {paras.map((text, i) => (
            <article key={i} className="chapter reveal">
              <header className="chapter__label">
                <div className="chapter__no" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <h2 className="chapter__title">{i === 0 ? t.chapterPeja : i === paras.length - 1 ? t.chapterWalls : ""}</h2>
              </header>
              <div>
                <p className={i === 0 ? "lead" : undefined}>{text}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="wrap" style={{ marginTop: 64 }}>
          <Link href={`${href(lang, "/")}#reserve`} className="btn btn--reserve">
            {t.reserve}
          </Link>
        </div>
      </section>
    </>
  );
}
