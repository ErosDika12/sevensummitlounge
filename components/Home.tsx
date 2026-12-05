import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Navigation, Phone } from "lucide-react";
import "./home.css";
import { HeroMedia } from "./HeroMedia";
import { Card, CardGrid, CardPhoto, CardUpload } from "./Card";
import { OpenBadge } from "./client";
import { Gallery, MapEmbed } from "./Widgets";
import { addressLines, HoursRows } from "./Footer";
import { directionsUrl, whatsappOn, whatsappUrl } from "./ActionBar";
import { menuIsPublic } from "./Sections";
import { Team } from "./Team";
import { EventsSection } from "./PosterSlider";
import { RotatingWord } from "./RotatingWord";
import { SummitClimb } from "./SummitClimb";
import { STROKE } from "./Icon";
import { FACTS } from "@/lib/facts";
import { photosFor, videoFor, type Photo } from "@/lib/media";
import { href, tr } from "@/lib/i18n";
import { filled, type GalleryItem, type ImageRef, type Lang, type MenuItem } from "@/lib/types";
import type { SiteData } from "@/lib/content";
import type { T } from "@/lib/site";

type P = { d: SiteData; lang: Lang; t: T };

/** Photos from `npm run media`, searched across the slots the home page uses. */
const allPhotos = () => ["hero", "food", "interior", "terrace", "event"].flatMap((s) => photosFor(s));
const pick = (prefix: string): Photo | null => allPhotos().find((p) => p.file.startsWith(prefix)) ?? null;
const largest = (p: Photo) => `${p.src}-${p.widths[p.widths.length - 1]}.webp`;
const ref = (p: Photo): ImageRef => ({ url: largest(p), width: p.width, height: p.height });

/** Which photo file belongs to each venue space. Riverside has none, so its card stays hidden. */
const PLACE_PHOTO: Record<string, string | undefined> = { terrace: "terrace-planters", interior: "interior-wood-bar" };
const MOSAIC = ["interior-candlelit-dinner", "food-coffee", "food-cocktail"];
const DISH_PHOTOS = ["food-risotto-served", "food-mixed-platter", "food-pizza", "food-breakfast-pan", "food-pasta", "food-crepes"];

/** Coffee cup with a curl of steam. */
function CoffeeCup({ className = "" }: { className?: string }) {
  return (
    <svg className={`home-draw ${className}`} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M26 6 C 22 12, 30 14, 26 20 M36 4 C 32 10, 40 13, 36 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 26 H48 V38 C48 48 40 54 30 54 C20 54 12 48 12 38 Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M48 30 C 58 30, 58 42, 47 42" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 58 H54" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Hero({ d, lang, t }: P) {
  const h = d.settings.home;
  const sq = lang === "sq";
  const still = pick("event-candle-table");
  const hv = videoFor("hero");
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      {still || hv ? (
        <HeroMedia
          image={still ? ref(still) : null}
          poster={hv ? { url: hv.poster, width: 2000, height: 1125 } : null}
          mp4={hv?.mp4 ?? ""}
          webm={hv?.webm ?? ""}
          alt={still?.alt[lang] ?? ""}
        />
      ) : null}
      <div className="home-hero__body home-wrap">
        <p className="home-label">{sq ? "Pejë, buzë Lumbardhit" : "Peja, on the Lumbardhi"}</p>
        <p className="home-rot">
          <RotatingWord words={sq ? ["kafe", "kokteje", "muzikë", "lumi"] : ["coffee", "cocktails", "music", "the river"]} />
        </p>
        <h1 className="home-h1" id="home-hero-title">
          {tr(h.heroTitle, lang)}
        </h1>
        <div className="home-row">
          <Link href={href(lang, "/menu")} className="home-btn home-btn--main">
            {t.seeMenu}
          </Link>
          <a href="#reserve" className="home-btn home-btn--ghost">
            {sq ? "Rezervo" : "Book a table"}
          </a>
        </div>
        <div className="home-hero__status">
          <OpenBadge hours={d.hours} closures={d.closures} t={t} lang={lang} closes={FACTS.closes} />
        </div>
      </div>
    </section>
  );
}

/** Six menu items with photos when the public menu is live, otherwise the six kitchen photos. */
function publicDishes(d: SiteData, lang: Lang): { key: string; image: ImageRef; title: string }[] {
  if (!menuIsPublic(d)) return [];
  const items = d.items
    .filter((i): i is MenuItem & { image: ImageRef } => !!i.image)
    .sort((a, b) => (a.signature_order ?? 1e9) - (b.signature_order ?? 1e9) || a.sort - b.sort)
    .slice(0, 6);
  return items.length === 6 ? items.map((i) => ({ key: `item-${i.id}`, image: i.image, title: tr(i.name, lang) })) : [];
}

function Food({ d, lang }: P) {
  const sq = lang === "sq";
  const items = publicDishes(d, lang);
  const photos = items.length ? [] : DISH_PHOTOS.flatMap((prefix) => {
    const p = pick(prefix);
    return p ? [p] : [];
  });
  return (
    <section className="home-sec home-paper" id="menu" aria-labelledby="home-food">
      <div className="home-wrap">
        <CoffeeCup className="home-draw--cup" />
        <h2 className="home-h2 split" id="home-food">
          {sq ? "Nga kuzhina, drejt në tryezë" : "From the kitchen, straight to the table"}
        </h2>
        <p className="home-lead">
          {sq
            ? "Mëngjes në tigan, pica nga furra, rizoto që vjen me avull. Pak gjëra, të bëra mirë."
            : "Breakfast in the pan, pizza from the oven, risotto that arrives steaming. A few things, done well."}
        </p>
        {items.length || photos.length ? (
          <CardGrid>
            {items.length
              ? items.map((i) => <Card key={i.key} media={<CardUpload image={i.image} alt="" />} title={i.title} />)
              : photos.map((p) => <Card key={p.file} media={<CardPhoto photo={p} lang={lang} decorative />} title={p.alt[lang]} />)}
          </CardGrid>
        ) : null}
        <Link href={href(lang, "/menu")} className="home-link">
          {sq ? "Menyja e plotë" : "The full menu"}
        </Link>
      </div>
    </section>
  );
}

/** Terrace and river: the venue spaces as cards, then three evening photos (Menata gallery). */
function Terrace({ d, lang, t }: P) {
  const sq = lang === "sq";
  const places = (d.settings.spaces?.items ?? []).flatMap((s) => {
    const file = PLACE_PHOTO[s.slot];
    const photo = file ? pick(file) : null;
    return photo ? [{ key: s.slot, photo, name: tr(s.name, lang), text: tr(s.text, lang) }] : [];
  });
  const gallery = MOSAIC.flatMap((prefix) => {
    const p = pick(prefix);
    return p ? [p] : [];
  }).map((p, i) => ({ id: i + 1, image: ref(p), alt: p.alt, sort: i, visible: true })) as unknown as GalleryItem[];
  if (!places.length && !gallery.length) return null;
  return (
    <section className="home-sec home-dark" id="place" aria-labelledby="home-place">
      <div className="home-wrap">
        <p className="home-label">{sq ? "Taraca dhe lumi" : "Terrace and river"}</p>
        <h2 className="home-h2 split" id="home-place">
          {sq ? "Ku do të uleni sot?" : "Where will you sit today?"}
        </h2>
        {places.length ? (
          <CardGrid cols="2">
            {places.map((p) => (
              <Card key={p.key} media={<CardPhoto photo={p.photo} lang={lang} decorative />} title={p.name}>
                <p className="card__text">{p.text}</p>
              </Card>
            ))}
          </CardGrid>
        ) : null}
        {gallery.length ? (
          <div className="home-mosaic">
            <Gallery items={gallery} lang={lang} t={t} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Real words only: things on the menu and around the place. */
function Marquee({ words }: { words: string[] }) {
  const row = [...words, ...words].join("  ·  ") + "  ·  "; // twice, so one copy is wider than a desktop screen
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        <span>{row}</span>
        <span>{row}</span>
      </div>
    </div>
  );
}

/** Weekly rituals: the owner's real recurring offers. Hidden until at least one is visible. */
function Rituals({ d, lang }: P) {
  if (!d.rituals.length) return null;
  return (
    <div className="home-rituals">
      <p className="home-label">{lang === "sq" ? "Çdo javë" : "Every week"}</p>
      <h3 className="home-h2 home-rituals__title">{lang === "sq" ? "Ritualet e javës" : "Weekly rituals"}</h3>
      <ul className="home-rituals__list">
        {d.rituals.map((r) => (
          <li key={r.id} className="home-ritual">
            {tr(r.schedule, lang) ? <p className="home-ritual__when">{tr(r.schedule, lang)}</p> : null}
            <h4 className="home-h3">{tr(r.title, lang)}</h4>
            {tr(r.description, lang) ? <p className="home-muted">{tr(r.description, lang)}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The chalkboard: one seasonal highlight the owners switch on in content/site.json (seasonal). */
function Chalkboard({ d, lang }: P) {
  const s = d.settings.seasonal;
  if (!s?.active || !filled(tr(s.title, lang))) return null;
  return (
    <section className="home-chalk" aria-labelledby="home-chalk-title">
      <div className="home-chalk__body">
        {tr(s.label, lang) ? <p className="home-chalk__label">{tr(s.label, lang)}</p> : null}
        <h3 className="home-chalk__title" id="home-chalk-title">
          {tr(s.title, lang)}
        </h3>
        {tr(s.text, lang) ? <p className="home-chalk__text">{tr(s.text, lang)}</p> : null}
      </div>
      {s.image ? (
        <div className="home-chalk__media">
          <Image src={s.image.url} alt={tr(s.title, lang)} width={s.image.width} height={s.image.height} sizes="(min-width: 900px) 40vw, 100vw" />
        </div>
      ) : null}
    </section>
  );
}

function Events({ d, lang, t }: P) {
  const chalk = !!d.settings.seasonal?.active && filled(tr(d.settings.seasonal?.title, lang));
  const extras = d.rituals.length || chalk ? (
    <>
      <Rituals d={d} lang={lang} t={t} />
      <Chalkboard d={d} lang={lang} t={t} />
    </>
  ) : null;
  // The anchor wraps the section so the menu's "Ngjarjet" link always has a target, even when there are no events yet.
  return (
    <div id="evenings">
      <EventsSection events={d.events} lang={lang} t={t} title={tr(d.settings.home.eventsTitle, lang)} label={t.navEvents}>
        {extras}
      </EventsSection>
    </div>
  );
}

/** Visit us: address, hours, call / WhatsApp / directions, map, and the call / WhatsApp booking block. */
function Visit({ d, lang, t }: P) {
  const b = d.settings.business;
  const sq = lang === "sq";
  const [l1, l2] = addressLines(b, lang);
  return (
    <section className="home-sec home-dark home-visit" id="find" aria-labelledby="home-find">
      <div className="home-wrap">
        <p className="home-label">{sq ? "Na vizitoni" : "Visit us"}</p>
        <h2 className="home-h2 split" id="home-find">
          {sq ? "Buzë Lumbardhit, në Pejë" : "On the Lumbardhi, in Peja"}
        </h2>
        <div className="home-split home-visit__grid">
          <div>
            <p className="home-lead">
              {l1}
              <br />
              {l2}
            </p>
            <div className="home-row">
              <a href={`tel:${b.phoneE164}`} className="home-btn home-btn--main">
                <Phone size={18} strokeWidth={STROKE} aria-hidden="true" /> {t.callUs}
              </a>
              {whatsappOn() ? (
                <a href={whatsappUrl(b, lang)} className="home-btn home-btn--ghost" rel="noopener" target="_blank">
                  <MessageCircle size={18} strokeWidth={STROKE} aria-hidden="true" /> {t.whatsapp}
                </a>
              ) : null}
              <a href={directionsUrl(b)} className="home-btn home-btn--ghost" rel="noopener" target="_blank">
                <Navigation size={18} strokeWidth={STROKE} aria-hidden="true" /> {t.directions}
              </a>
            </div>
            <table className="home-hours">
              <tbody>
                <HoursRows hours={d.hours} lang={lang} t={t} />
              </tbody>
            </table>
          </div>
          <MapEmbed lat={b.lat} lng={b.lng} t={t} />
        </div>

        <div className="home-card home-visit__book" id="reserve">
          <h3 className="home-h2" id="home-book-title">
            {sq ? "Ju ruajmë një tavolinë" : "We'll keep a table for you"}
          </h3>
          <p className="home-lead">
            {sq ? "Na telefononi, na thoni kur vini dhe sa veta jeni." : "Give us a call and tell us when you're coming and how many you are."}
          </p>
          <div className="home-row home-visit__book-row">
            <a href={`tel:${b.phoneE164}`} className="home-btn home-btn--main">
              <Phone size={18} strokeWidth={STROKE} aria-hidden="true" /> {sq ? "Telefono" : "Call"} {b.phone}
            </a>
            {whatsappOn() ? (
              <a href={whatsappUrl(b, lang)} className="home-btn home-btn--line" rel="noopener" target="_blank">
                <MessageCircle size={18} strokeWidth={STROKE} aria-hidden="true" /> {t.whatsapp}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

/** The home page, top to bottom. Server-rendered; only the widgets inside are client components. */
export function HomeSections({ d, lang, t }: P) {
  const sq = lang === "sq";
  return (
    <>
      <Hero d={d} lang={lang} t={t} />
      <Marquee
        words={sq ? ["Kafe", "Kokteje", "Pica nga furra", "Rizoto", "Mëngjes në tigan", "Krepa", "Pasta"] : ["Coffee", "Cocktails", "Pizza from the oven", "Risotto", "Breakfast in the pan", "Crêpes", "Pasta"]}
      />
      <Food d={d} lang={lang} t={t} />
      {/* Suspense boundaries let React hydrate each section in its own short task instead of one long one. */}
      <Suspense>
        <SummitClimb peaks={d.peaks} lang={lang} intro={pick("interior-expedition-wall")} />
      </Suspense>
      <Suspense>
        <Terrace d={d} lang={lang} t={t} />
      </Suspense>
      <Team d={d} lang={lang} />
      <Marquee words={sq ? ["Muzikë", "Lumbardhi", "Taraca", "Kokteje", "Pejë", "Mbrëmje"] : ["Music", "The Lumbardhi", "The terrace", "Cocktails", "Peja", "Evenings"]} />
      <Suspense>
        <Events d={d} lang={lang} t={t} />
      </Suspense>
      <Suspense>
        <Visit d={d} lang={lang} t={t} />
      </Suspense>
    </>
  );
}
