import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Facts, Peaks } from "@/components/Sections";
import { PhotoCaption, PhotoSlot } from "@/components/PhotoSlot";
import { CLIMB } from "@/lib/climb";
import { formatDate, formatMeters, href, isLang, tr } from "@/lib/i18n";
import { photosFor } from "@/lib/media";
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
  const summitPhotos = photosFor("summit");

  return (
    <>
      <section className="section section--dark on-dark" style={{ paddingBottom: 96 }}>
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

      <section className="section" aria-labelledby="timeline-title">
        <div className="wrap">
          <h2 className="h2" id="timeline-title">
            {lang === "sq" ? "Shtatë majat, me radhë" : "The seven summits, in order"}
          </h2>
          <ol className="timeline">
            {CLIMB.map((c, i) => {
              const peak = d.peaks.find((p) => p.peak === c.peak);
              const photo = summitPhotos.find((p) => p.file.startsWith(`summit-${c.slug}`)) ?? null;
              const name = lang === "sq" ? c.sq : c.peak;
              return (
                <li key={c.slug} className={`tl reveal${i % 2 ? " tl--flip" : ""}`}>
                  <div className="tl__text">
                    <p className="tl__no" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="tl__peak">{name}</h3>
                    <p className="tl__meta">
                      {peak ? (
                        <>
                          {tr(peak.continent, lang)} · <span className="num">{formatMeters(peak.height_m, lang)}</span> ·{" "}
                        </>
                      ) : null}
                      <time dateTime={c.date}>{formatDate(c.date, lang)}</time>
                    </p>
                    {i === CLIMB.length - 1 ? (
                      <p className="muted">{lang === "sq" ? "Maja e fundit. Mrika ishte 17 vjeçe." : "The last summit. Mrika was 17."}</p>
                    ) : null}
                    {photo ? (
                      <div className="tl__capdesk">
                        <PhotoCaption lang={lang} text={photo.alt[lang]} beside />
                      </div>
                    ) : null}
                  </div>
                  <figure className="tl__fig">
                    <PhotoSlot
                      photo={photo}
                      ratio="3 / 2"
                      tone={i % 2 ? "river" : "navy"}
                      lang={lang}
                      alt={name}
                      label={lang === "sq" ? `Foto nga maja: ${name}` : `Summit photo: ${name}`}
                      sizes="(min-width: 1024px) 45vw, 100vw"
                    />
                    {photo ? (
                      <figcaption className="tl__capmob">
                        <PhotoCaption lang={lang} text={photo.alt[lang]} />
                      </figcaption>
                    ) : null}
                  </figure>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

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
