import Image from "next/image";
import Link from "next/link";
import { Navigation, Phone } from "lucide-react";
import "./home.css";
import { HeroMedia } from "./HeroMedia";
import { PhotoSlot } from "./PhotoSlot";
import { OpenBadge } from "./client";
import { ReserveForm } from "./ReserveForm";
import { Gallery, MapEmbed } from "./Widgets";
import { addressLines, HoursRows } from "./Footer";
import { directionsUrl } from "./ActionBar";
import { menuIsPublic } from "./Sections";
import { Team } from "./Team";
import { EventsSection } from "./PosterSlider";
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
const MOSAIC = [
  "interior-candlelit-dinner",
  "interior-wood-detail",
  "food-coffee",
  "food-crepes",
  "food-cocktail",
  "food-omelette",
  "food-pasta",
  "food-risotto",
];
const DISH_PHOTOS = ["food-risotto-served", "food-mixed-platter", "food-pizza", "food-breakfast-pan"];

/** Hand-drawn: seven peaks that run down into a river. */
function MountainLine({ className = "" }: { className?: string }) {
  return (
    <svg className={`home-draw ${className}`} viewBox="0 0 320 60" aria-hidden="true">
      <path
        d="M2 52 L30 30 L42 38 L64 14 L80 34 L98 22 L116 40 L140 6 L160 36 L178 24 L196 42 L214 18 L234 44 C 250 50, 262 46, 276 50 S 302 54, 318 50"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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

type Dish = { key: string; url: string; width: number; height: number; alt: string };

/** Menu items with photos when the public menu is live (four of them), otherwise the kitchen photos. */
function dishesFor(d: SiteData, lang: Lang): Dish[] {
  if (menuIsPublic(d)) {
    const items = d.items
      .filter((i): i is MenuItem & { image: ImageRef } => !!i.image)
      .sort((a, b) => (a.signature_order ?? 1e9) - (b.signature_order ?? 1e9) || a.sort - b.sort)
      .slice(0, 4);
    if (items.length === 4)
      return items.map((i) => ({ key: `item-${i.id}`, url: i.image.url, width: i.image.width, height: i.image.height, alt: tr(i.name, lang) }));
  }
  return DISH_PHOTOS.flatMap((prefix) => {
    const p = pick(prefix);
    return p ? [{ key: prefix, url: largest(p), width: p.width, height: p.height, alt: p.alt[lang] }] : [];
  });
}

function Food({ d, lang }: P) {
  const sq = lang === "sq";
  const dishes = dishesFor(d, lang);
  return (
    <section className="home-sec home-paper" id="menu" aria-labelledby="home-food">
      <div className="home-wrap">
        <CoffeeCup className="home-draw--cup" />
        <h2 className="home-h2" id="home-food">
          {sq ? "Nga kuzhina, drejt në tryezë" : "From the kitchen, straight to the table"}
        </h2>
        <p className="home-lead">
          {sq
            ? "Mëngjes në tigan, pica nga furra, rizoto që vjen me avull. Pak gjëra, të bëra mirë."
            : "Breakfast in the pan, pizza from the oven, risotto that arrives steaming. A few things, done well."}
        </p>
        {dishes.length ? (
          <ul className="home-dishes">
            {dishes.map((dish, i) => (
              <li key={dish.key} className={`home-dish${i === 0 ? " home-dish--big" : ""}`}>
                <div className="home-dish__media">
                  {/* The caption below describes the dish, so the image itself is decorative. */}
                  <Image src={dish.url} alt="" fill sizes="(min-width: 1024px) 30vw, 90vw" />
                </div>
                <p className="home-cap">{dish.alt}</p>
              </li>
            ))}
          </ul>
        ) : null}
        <Link href={href(lang, "/menu")} className="home-link">
          {sq ? "Menyja e plotë" : "The full menu"}
        </Link>
      </div>
    </section>
  );
}

function Place({ d, lang }: P) {
  const sq = lang === "sq";
  const places = (d.settings.spaces?.items ?? []).flatMap((s) => {
    const file = PLACE_PHOTO[s.slot];
    const photo = file ? pick(file) : null;
    return photo ? [{ key: s.slot, photo, name: tr(s.name, lang), text: tr(s.text, lang) }] : [];
  });
  if (!places.length) return null;
  return (
    <section className="home-sec" id="place" aria-labelledby="home-place">
      <div className="home-wrap">
        <h2 className="home-h2" id="home-place">
          {sq ? "Ku do të uleni sot?" : "Where will you sit today?"}
        </h2>
        <div className="home-places">
          {places.map((p, i) => (
            <article key={p.key} className={`home-place${i % 2 ? " home-place--flip" : ""}`}>
              <div className="home-place__media">
                <PhotoSlot photo={p.photo} ratio="4 / 3" lang={lang} alt="" decorative sizes="(min-width: 1024px) 50vw, 100vw" />
              </div>
              <div className="home-place__text">
                <h3 className="home-h3">{p.name}</h3>
                <p>{p.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Mosaic({ lang, t }: { lang: Lang; t: T }) {
  const items = MOSAIC.flatMap((prefix) => {
    const p = pick(prefix);
    return p ? [p] : [];
  });
  const gallery = items.map((p, i) => ({
    id: i + 1,
    image: ref(p),
    alt: p.alt,
    sort: i,
    visible: true,
  })) as unknown as GalleryItem[];
  if (!gallery.length) return null;
  return (
    <section className="home-sec home-paper" id="mosaic" aria-labelledby="home-mosaic">
      <div className="home-wrap">
        <h2 className="home-h2" id="home-mosaic">
          {lang === "sq" ? "Një ditë te ne" : "A day with us"}
        </h2>
        <div className="home-mosaic">
          <Gallery items={gallery} lang={lang} t={t} />
        </div>
      </div>
    </section>
  );
}

function Story({ lang }: { lang: Lang }) {
  const sq = lang === "sq";
  const photo = pick("interior-expedition-wall");
  return (
    <section className="home-sec home-dark" id="story" aria-labelledby="home-story">
      <div className="home-wrap home-split">
        {photo ? <PhotoSlot photo={photo} ratio="4 / 5" lang={lang} alt="" decorative sizes="(min-width: 1024px) 40vw, 100vw" className="home-tilt" /> : null}
        <div>
          <MountainLine className="home-draw--peaks" />
          <h2 className="home-h2" id="home-story">
            {sq ? "Nga shtatë maja, kthim te lumi" : "From seven summits, back to the river"}
          </h2>
          <p className="home-lead">
            {sq
              ? "Arianit dhe Mrika, baba e bijë nga Peja, u ngjitën në majën më të lartë të çdo kontinenti, pastaj u kthyen dhe hapën këtë vend buzë Lumbardhit."
              : "Arianit and Mrika, a father and daughter from Peja, climbed the highest peak on every continent, then came home and opened this place on the Lumbardhi."}
          </p>
          <Link href={href(lang, "/story")} className="home-link home-link--light">
            {sq ? "Lexoni historinë" : "Read the story"}
          </Link>
        </div>
      </div>
    </section>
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

/** The chalkboard: one seasonal highlight the owners switch on in the admin. */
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
  return (
    <EventsSection events={d.events} lang={lang} t={t} title={tr(d.settings.home.eventsTitle, lang)} label={t.navEvents}>
      {extras}
    </EventsSection>
  );
}

function Booking({ d, lang, t }: P) {
  const b = d.settings.business;
  const sq = lang === "sq";
  const table = pick("interior-candlelit-dinner");
  return (
    <section className="home-sec home-book" id="reserve" aria-labelledby="home-book-title">
      <div className="home-wrap home-split home-split--book">
        <div className="home-card">
          <h2 className="home-h2" id="home-book-title">
            {sq ? "Ju ruajmë një tavolinë" : "We'll keep a table for you"}
          </h2>
          <p className="home-lead">
            {sq ? "Na thoni kur vini dhe sa veta jeni. Ju konfirmojmë me telefon." : "Tell us when you're coming and how many you are. We confirm by phone."}
          </p>
          <ReserveForm
            lang={lang}
            t={t}
            hours={d.hours}
            closures={d.closures}
            success={tr(d.settings.home.reserveSuccess, lang)}
            phone={b.phone}
            phoneE164={b.phoneE164}
          />
        </div>
        {table ? <PhotoSlot photo={table} ratio="3 / 4" lang={lang} alt="" decorative sizes="(min-width: 1024px) 40vw, 100vw" className="home-book__img" /> : null}
      </div>
    </section>
  );
}

function FindUs({ d, lang, t }: P) {
  const b = d.settings.business;
  const sq = lang === "sq";
  const [l1, l2] = addressLines(b, lang);
  return (
    <section className="home-sec home-paper" id="find" aria-labelledby="home-find">
      <div className="home-wrap home-split">
        <div>
          <h2 className="home-h2" id="home-find">
            {sq ? "Na gjeni" : "Find us"}
          </h2>
          <p className="home-lead">
            {l1}
            <br />
            {l2}
          </p>
          <div className="home-row">
            <a href={directionsUrl(b)} className="home-btn home-btn--main" rel="noopener" target="_blank">
              <Navigation size={18} strokeWidth={STROKE} aria-hidden="true" /> {t.directions}
            </a>
            <a href={`tel:${b.phoneE164}`} className="home-btn home-btn--line">
              <Phone size={18} strokeWidth={STROKE} aria-hidden="true" /> {b.phone}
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
    </section>
  );
}

/** The home page, top to bottom. Server-rendered; only the widgets inside are client components. */
export function HomeSections({ d, lang, t }: P) {
  return (
    <>
      <Hero d={d} lang={lang} t={t} />
      <Food d={d} lang={lang} t={t} />
      <Place d={d} lang={lang} t={t} />
      <Mosaic lang={lang} t={t} />
      <Story lang={lang} />
      <Team d={d} lang={lang} />
      <Events d={d} lang={lang} t={t} />
      <Booking d={d} lang={lang} t={t} />
      <FindUs d={d} lang={lang} t={t} />
    </>
  );
}
