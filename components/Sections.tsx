import Image from "next/image";
import Link from "next/link";
import { ArrowRight, AtSign, Camera, ExternalLink, MessageCircle, Phone, Star } from "lucide-react";
import { STROKE } from "./Icon";
import { Ridge } from "./Logo";
import { AltitudeIndicator, OpenBadge } from "./client";
import { HeroMedia } from "./HeroMedia";
import { PeakProfile } from "./PeakProfile";
import { FindYourTableLazy as FindYourTable } from "./FindYourTableLazy";
import { hasTaggedItems } from "@/lib/fyt";
import { addressLines, HoursRows } from "./Footer";
import { ReserveForm } from "./ReserveForm";
import { EventsList, Gallery, MapEmbed } from "./Widgets";
import { formatDate, formatMeters, formatMonth, formatPrice, href, tr } from "@/lib/i18n";
import { filled, type Lang } from "@/lib/types";
import type { SiteData } from "@/lib/content";
import type { T } from "@/lib/site";

type P = { d: SiteData; lang: Lang; t: T };

const Paragraphs = ({ text }: { text: string }) => (
  <>
    {text
      .split(/\n{2,}/)
      .filter(Boolean)
      .map((p, i) => (
        <p key={i}>{p}</p>
      ))}
  </>
);

/** Section label with its altitude on the ascent. */
const Label = ({ children, alt }: { children: React.ReactNode; alt?: string }) => (
  <p className="label">
    <span>{children}</span>
    {alt ? <span className="label__alt">{alt}</span> : null}
  </p>
);

/** Shown instead of a photo until the owner uploads real ones. Never a stock or generated image. */
const Awaiting = ({ ratio = "4 / 5", note }: { ratio?: string; note: string }) => (
  <div className="frame awaiting reveal-img" style={{ aspectRatio: ratio }} role="img" aria-label={note}>
    <div>
      <Camera size={24} strokeWidth={STROKE} aria-hidden="true" />
      {note}
    </div>
  </div>
);

export function Hero({ d, lang, t }: P) {
  const h = d.settings.home;
  const media = d.settings.hero;
  const alt = filled(tr(media.alt, lang)) ? tr(media.alt, lang) : "";
  return (
    <section className="hero on-dark" aria-labelledby="hero-title">
      <HeroMedia image={media.image} poster={media.poster} mp4={media.videoMp4} webm={media.videoWebm} alt={alt} />
      <div className="hero__scrim" aria-hidden="true" />
      <Ridge className="hero__ridge" />
      <div className="wrap hero__in">
        <p className="hero__eyebrow">{tr(h.heroEyebrow, lang)}</p>
        <h1 className="h1" id="hero-title">
          {tr(h.heroTitle, lang)}
        </h1>
        <p className="hero__sub">{tr(h.heroSubtitle, lang)}</p>
        <div className="hero__actions">
          <a href="#reserve" className="btn btn--reserve">
            {t.reserve}
          </a>
          <Link href={href(lang, "/menu")} className="btn btn--light">
            {t.seeMenu}
          </Link>
        </div>
        <OpenBadge hours={d.hours} closures={d.closures} t={t} />
      </div>
      <p className="hero__coords" aria-hidden="true">42.6579° N, 20.2932° E · 511 m</p>
    </section>
  );
}

export function Story({ d, lang, t }: P) {
  const h = d.settings.home;
  const photos = d.storyPhotos;
  return (
    <section className="section section--dark on-dark" id="story" aria-labelledby="story-title">
      <div className="wrap">
        <div className="story">
          <div className="reveal story__sticky">
            <Label alt={formatMeters(1200, lang)}>{tr(h.storyLabel, lang)}</Label>
            <h2 className="h2" id="story-title">
              {tr(h.storyTitle, lang)}
            </h2>
            <div className="story__body">
              <Paragraphs text={tr(h.storyBody, lang)} />
            </div>
            <p style={{ marginTop: 32 }}>
              <Link href={href(lang, "/story")} className="arrowlink">
                {t.readStory} <ArrowRight size={18} strokeWidth={STROKE} aria-hidden="true" />
              </Link>
            </p>
          </div>
          <div className="story__media reveal">
            {photos.length ? (
              photos.slice(0, 2).map((p, i) => (
                <figure key={p.id} className="story__fig">
                  <div className="frame reveal-img" style={{ aspectRatio: i === 0 ? "4 / 5" : "3 / 2" }}>
                    <Image
                      src={p.image.url}
                      alt={tr(p.alt, lang)}
                      width={p.image.width}
                      height={p.image.height}
                      sizes="(min-width: 1024px) 50vw, 100vw"
                    />
                  </div>
                  {tr(p.caption, lang) ? <figcaption>{tr(p.caption, lang)}</figcaption> : null}
                </figure>
              ))
            ) : (
              <Awaiting note={lang === "sq" ? "Fotot e ekspeditave vijnë së shpejti." : "Expedition photos coming soon."} />
            )}
          </div>
        </div>
        <Facts lang={lang} t={t} />
        <Peaks d={d} lang={lang} t={t} />
      </div>
    </section>
  );
}

/** The climb in numbers. All verified facts; set large, never animated as counters. */
export function Facts({ lang, t }: { lang: Lang; t: T }) {
  const items: [React.ReactNode, string][] = [
    ["7", t.factSummits],
    [<>17<small>{lang === "sq" ? "vjeç" : "yrs"}</small></>, t.factAge],
    [lang === "sq" ? "15.08.2019" : "15 Aug 2019", t.factDate],
    [<>{(8848).toLocaleString(lang === "sq" ? "de-DE" : "en-GB")}<small>m</small></>, t.factEverest],
  ];
  return (
    <dl className="facts reveal">
      {items.map(([n, l], i) => (
        <div key={i}>
          <dt className="sr-only">{l}</dt>
          <dd style={{ margin: 0 }}>
            <div className="fact__n" aria-hidden="true">{n}</div>
            <div className="fact__l">{l}</div>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const pullReview = (d: SiteData) => d.reviews.find((x) => x.text.length < 260 && filled(x.source_url)) ?? d.reviews[0];

/** One real review, set large between sections. Word for word, linked to its source. */
export function PullQuote({ d, lang, t }: P) {
  const r = pullReview(d);
  if (!r) return null;
  return (
    <section className="section--paper" aria-label={t.reviewsCount}>
      <figure className="wrap pull reveal" lang="en">
        <blockquote>{r.text}</blockquote>
        <figcaption lang={lang}>
          <span>
            <strong>{r.reviewer_name}</strong>, {r.platform}, {formatMonth(r.review_month, lang)}
          </span>
          {filled(r.source_url) ? (
            <a href={r.source_url} className="textlink" rel="noopener" target="_blank">
              {t.readOn} {r.platform}
            </a>
          ) : null}
        </figcaption>
      </figure>
    </section>
  );
}

export function Peaks({ d, lang, t, level = 3 }: P & { level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className="peaks">
      <H className="label" style={{ fontFamily: "var(--font-text)" }}>
        {t.peaksTitle}
      </H>
      <PeakProfile peaks={d.peaks} lang={lang} caption={t.profileCaption} />
      <ol className="sr-only">
        {d.peaks.map((p) => (
          <li key={p.id}>
            <div className="peaks__name">{p.peak}</div>
            <div className="peaks__meta">
              <span>{tr(p.continent, lang)}</span>
              <span className="num">{formatMeters(p.height_m, lang)}</span>
              {p.year ? <span className="num">{p.year}</span> : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function MenuPreview({ d, lang, t }: P) {
  const h = d.settings.home;
  const sig = d.items
    .filter((i) => i.signature_order !== null)
    .sort((a, b) => (a.signature_order ?? 0) - (b.signature_order ?? 0))
    .slice(0, 6);
  return (
    <section className="section" id="menu" aria-labelledby="menu-title">
      <div className="wrap">
        <div className="head reveal">
          <div>
            <Label alt={formatMeters(2500, lang)}>{t.navMenu}</Label>
            <h2 className="h2" id="menu-title">
              {tr(h.menuTitle, lang)}
            </h2>
            {sig.length ? <p className="lead">{tr(h.menuIntro, lang)}</p> : <p className="lead">{t.menuComing}</p>}
          </div>
          <Link href={href(lang, "/menu")} className="arrowlink">
            {t.fullMenu} <ArrowRight size={18} strokeWidth={STROKE} aria-hidden="true" />
          </Link>
        </div>
        {sig.length ? (
          <ul className="cards reveal" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {sig.map((i) => (
              <li key={i.id} className="card">
                {i.image ? (
                  <div className="card__img reveal-img">
                    <Image src={i.image.url} alt={tr(i.name, lang)} width={i.image.width} height={i.image.height} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
                  </div>
                ) : null}
                <div>
                  <div className="card__top">
                    <h3 className="card__name">{tr(i.name, lang)}</h3>
                    {i.price_cents !== null ? <span className="card__price">{formatPrice(i.price_cents, lang)}</span> : null}
                  </div>
                  {tr(i.description, lang) ? <p className="card__desc">{tr(i.description, lang)}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export function FindYourTableSection({ d, lang, t }: P) {
  if (!hasTaggedItems(d.items)) return null;
  return (
    <section className="section section--paper" id="find" aria-labelledby="find-title">
      <div className="wrap">
        <h2 className="sr-only" id="find-title">
          {t.fytTitle}
        </h2>
        <FindYourTable items={d.items} hours={d.hours} closures={d.closures} lang={lang} t={t} reserveHref={null} />
      </div>
    </section>
  );
}

export function Place({ d, lang, t }: P) {
  const h = d.settings.home;
  return (
    <section className="section" id="place" aria-labelledby="place-title">
      <div className="wrap">
        <div className="head reveal">
          <div>
            <Label alt={formatMeters(5000, lang)}>{t.navGallery}</Label>
            <h2 className="h2" id="place-title">
              {tr(h.placeTitle, lang)}
            </h2>
            <p className="lead">{tr(h.placeIntro, lang)}</p>
          </div>
          <a href={d.settings.business.instagram} className="arrowlink" rel="noopener" target="_blank">
            <AtSign size={18} strokeWidth={STROKE} aria-hidden="true" /> @sevensummits.lounge
          </a>
        </div>
        {d.gallery.length ? (
          <Gallery items={d.gallery} lang={lang} t={t} />
        ) : (
          <div className="grid grid--empty">
            {(lang === "sq"
              ? ["Tarraca buzë lumit", "Salla brenda", "Lumi", "Dimri"]
              : ["The river terrace", "Inside", "The river", "Winter"]
            ).map((n) => (
              <Awaiting key={n} note={n} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Evenings({ d, lang, t }: P) {
  if (!d.events.length) return null;
  return <EventsList events={d.events} lang={lang} t={t} title={tr(d.settings.home.eventsTitle, lang)} label={t.navEvents} />;
}

const Stars = ({ n }: { n: number }) => (
  <span className="stars" role="img" aria-label={`${n}/5`}>
    {Array.from({ length: 5 }, (_, i) => (
      <Star key={i} size={14} strokeWidth={STROKE} fill={i < n ? "currentColor" : "none"} aria-hidden="true" />
    ))}
  </span>
);

export function Reviews({ d, lang, t }: P) {
  // The pull quote above already shows one review; do not repeat it here.
  const reviews = d.reviews.filter((r) => r.id !== pullReview(d)?.id).slice(0, 6);
  if (!d.ratings.length && !reviews.length) return null;
  return (
    <section className="section" id="reviews" aria-labelledby="reviews-title">
      <div className="wrap">
        <div className="head reveal">
          <div>
            <Label alt={formatMeters(7500, lang)}>{lang === "sq" ? "Vlerësimet" : "Reviews"}</Label>
            <h2 className="h2" id="reviews-title">
              {tr(d.settings.home.reviewsTitle, lang)}
            </h2>
          </div>
        </div>
        {d.ratings.length ? (
          <div className="ratings reveal">
            {d.ratings.map((r) => (
              <div key={r.id} className="rating">
                <div className="rating__score">
                  {lang === "sq" ? r.score.replace(".", ",") : r.score}
                  <small> / 5</small>
                </div>
                <div>
                  <strong>{r.platform}</strong>, {r.review_count} {t.reviewsCount}
                </div>
                <div className="rating__meta">
                  {tr(r.note, lang) ? <>{tr(r.note, lang)}. </> : null}
                  {t.checked} {formatMonth(r.checked_on.slice(0, 7), lang)}.{" "}
                  {filled(r.source_url) ? (
                    <a href={r.source_url} className="textlink" rel="noopener" target="_blank">
                      {t.ratingSource}
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {reviews.length ? (
          <div className="reviews">
            {reviews.map((r) => (
              <figure key={r.id} className="review reveal" lang="en">
                <Stars n={r.rating} />
                <blockquote>
                  <p>&ldquo;{r.text}&rdquo;</p>
                </blockquote>
                <figcaption lang={lang}>
                  <span>
                    <strong>{r.reviewer_name}</strong>, {r.platform}, {formatMonth(r.review_month, lang)}
                  </span>
                  {filled(r.source_url) ? (
                    <a href={r.source_url} className="textlink" rel="noopener" target="_blank">
                      {t.readOn} {r.platform} <ExternalLink size={12} strokeWidth={STROKE} aria-hidden="true" style={{ display: "inline" }} />
                    </a>
                  ) : null}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function Reserve({ d, lang, t }: P) {
  const b = d.settings.business;
  const h = d.settings.home;
  const [l1, l2] = addressLines(b, lang);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Belgrade" });
  const upcomingClosures = d.closures.filter((c) => c.date_to >= today);
  return (
    <section className="section section--dark on-dark" id="reserve" aria-labelledby="reserve-title">
      <div className="wrap summit">
        <div>
          <Label alt={formatMeters(8848, lang)}>{lang === "sq" ? "Maja" : "Summit"}</Label>
          <h2 className="h2" id="reserve-title">
            {tr(h.reserveTitle, lang)}
          </h2>
          <p className="lead" style={{ marginTop: 20 }}>
            {tr(h.reserveIntro, lang)}
          </p>
          <ReserveForm
            lang={lang}
            t={t}
            hours={d.hours}
            closures={d.closures}
            success={tr(h.reserveSuccess, lang)}
            phone={b.phone}
            phoneE164={b.phoneE164}
          />
        </div>
        <div className="info">
          <div>
            <h3>{t.phone}</h3>
            <div className="contactrow">
              <a href={`tel:${b.phoneE164}`} className="btn btn--light">
                <Phone size={18} strokeWidth={STROKE} aria-hidden="true" /> {b.phone}
              </a>
              {filled(b.whatsapp) ? (
                <a href={`https://wa.me/${b.whatsapp.replace(/\D/g, "")}`} className="btn btn--light" rel="noopener" target="_blank">
                  <MessageCircle size={18} strokeWidth={STROKE} aria-hidden="true" /> {t.whatsapp}
                </a>
              ) : null}
              {filled(b.viber) ? (
                <a href={`viber://chat?number=%2B${b.viber.replace(/\D/g, "")}`} className="btn btn--light">
                  <MessageCircle size={18} strokeWidth={STROKE} aria-hidden="true" /> {t.viber}
                </a>
              ) : null}
            </div>
          </div>
          <div>
            <h3>{t.address}</h3>
            <p>
              {l1}
              <br />
              {l2}
            </p>
            <p style={{ marginTop: 8 }}>
              <a href={b.mapUrl} className="textlink" rel="noopener" target="_blank">
                {t.directions}
              </a>
            </p>
          </div>
          <MapEmbed lat={b.lat} lng={b.lng} t={t} />
          <div>
            <h3>{t.hours}</h3>
            <table className="hours">
              <tbody>
                <HoursRows hours={d.hours} lang={lang} t={t} />
              </tbody>
            </table>
            {upcomingClosures.length ? (
              <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0", fontSize: "0.875rem" }} className="muted">
                {upcomingClosures.map((c) => (
                  <li key={c.id}>
                    {t.closed}: {formatDate(c.date_from, lang)}
                    {c.date_to !== c.date_from ? ` - ${formatDate(c.date_to, lang)}` : ""}
                    {tr(c.note, lang) ? `, ${tr(c.note, lang)}` : ""}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export { AltitudeIndicator };
