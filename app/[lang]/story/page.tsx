import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Facts, Peaks } from "@/components/Sections";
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

  // Chapters: each paragraph is one, with the completion date set large after the first.
  type Chapter = { title: string; big?: string; text: string };
  const chapters: Chapter[] = paras.map((text, i) => ({
    title: i === 0 ? t.chapterPeja : i === paras.length - 1 && paras.length > 1 ? t.chapterWalls : "",
    text,
  }));
  chapters.splice(Math.min(1, chapters.length), 0, {
    title: t.factDate,
    big: lang === "sq" ? "15.08.2019" : "15 Aug 2019",
    text: t.factAge.charAt(0).toUpperCase() + t.factAge.slice(1) + ".",
  });

  return (
    <>
      <section className="section section--dark on-dark" style={{ paddingBottom: 96 }}>
        <div className="wrap">
          <p className="label">
            <span>{t.navStory}</span>
          </p>
          <h1 className="h1" style={{ maxWidth: "16ch" }}>
            {tr(s.title, lang)}
          </h1>
          <p className="lead" style={{ marginTop: 24 }}>
            {tr(s.intro, lang)}
          </p>
          <Facts lang={lang} t={t} />
          <Peaks d={d} lang={lang} t={t} level={2} />
        </div>
      </section>
      <section className="section" aria-label={t.navStory}>
        <div className="wrap chapters">
          {chapters.map((c, i) => (
            <article key={i} className="chapter reveal">
              <header className="chapter__label">
                <div className="chapter__no" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </div>
                {c.title ? <h2 className="chapter__title">{c.title}</h2> : null}
              </header>
              <div>
                {c.big ? (
                  <p className="chapter__big" aria-hidden="true" style={{ marginBottom: 24, maxWidth: "none" }}>
                    {c.big}
                  </p>
                ) : null}
                <p className={i === 0 ? "lead" : undefined}>{c.text}</p>
              </div>
            </article>
          ))}
        </div>
        {d.storyPhotos.length ? (
          <div className="wrap" style={{ marginTop: 64 }}>
            <div className="grid">
              {d.storyPhotos.map((p) => (
                <figure key={p.id} style={{ margin: 0 }}>
                  <div className="frame reveal-img" style={{ aspectRatio: "4 / 5" }}>
                    <Image src={p.image.url} alt={tr(p.alt, lang)} width={p.image.width} height={p.image.height} sizes="(min-width: 768px) 33vw, 50vw" />
                  </div>
                  {tr(p.caption, lang) ? <figcaption className="muted" style={{ fontSize: "0.875rem", marginTop: 8 }}>{tr(p.caption, lang)}</figcaption> : null}
                </figure>
              ))}
            </div>
          </div>
        ) : null}
        <div className="wrap" style={{ marginTop: 64 }}>
          <Link href={`${href(lang, "/")}#reserve`} className="btn btn--reserve">
            {t.reserve}
          </Link>
        </div>
      </section>
    </>
  );
}
