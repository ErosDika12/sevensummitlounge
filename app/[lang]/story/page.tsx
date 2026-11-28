import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Peaks } from "@/components/Sections";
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
  // Until Arianit and Mrika send the full text, show the verified short version from the homepage.
  const body = filled(tr(s.body, lang)) ? tr(s.body, lang) : tr(d.settings.home.storyBody, lang);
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
          <Peaks d={d} lang={lang} t={t} level={2} />
        </div>
      </section>
      <section className="section">
        <div className="wrap prose" style={{ paddingBottom: 0 }}>
          {body
            .split(/\n{2,}/)
            .filter(Boolean)
            .map((p, i) => (
              <p key={i} className={i === 0 ? "lead" : undefined} style={{ marginBottom: 20 }}>
                {p}
              </p>
            ))}
        </div>
        {d.storyPhotos.length ? (
          <div className="wrap" style={{ marginTop: 64 }}>
            <div className="grid">
              {d.storyPhotos.map((p) => (
                <figure key={p.id} style={{ margin: 0 }}>
                  <div className="frame" style={{ aspectRatio: "4 / 5" }}>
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
