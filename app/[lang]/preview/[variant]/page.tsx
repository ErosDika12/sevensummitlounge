import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Figtree, Fraunces, Lora, Young_Serif } from "next/font/google";
import { Navigation, Phone } from "lucide-react";
import "./v5.css";
import { PhotoSlot } from "@/components/PhotoSlot";
import { OpenBadge } from "@/components/client";
import { ReserveForm } from "@/components/ReserveForm";
import { Gallery, MapEmbed } from "@/components/Widgets";
import { addressLines, HoursRows } from "@/components/Footer";
import { directionsUrl } from "@/components/ActionBar";
import { STROKE } from "@/components/Icon";
import { FACTS } from "@/lib/facts";
import { photosFor, type Photo } from "@/lib/media";
import { href, isLang, tr } from "@/lib/i18n";
import { loadSite, uiFor } from "@/lib/site";
import type { GalleryItem } from "@/lib/types";

// Two candidate looks for the v5 home page. Design previews only: not linked, not indexed.
const youngSerif = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--v5-display-a" });
const figtree = Figtree({ subsets: ["latin"], variable: "--v5-body-a" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--v5-display-b", axes: ["SOFT", "opsz"] });
const lora = Lora({ subsets: ["latin"], variable: "--v5-body-b" });

const VARIANTS = ["warm-a", "warm-b"] as const;
export const dynamicParams = false;
export function generateStaticParams() {
  return VARIANTS.map((variant) => ({ variant }));
}
export const metadata: Metadata = { title: "v5 preview", robots: { index: false, follow: false } };

const all = () => ["hero", "food", "interior", "terrace", "event"].flatMap((s) => photosFor(s));
const pick = (file: string): Photo | null => all().find((p) => p.file.startsWith(file)) ?? null;

/** Simple hand-drawn line: seven peaks that run down into a river. */
function MountainLine({ className = "" }: { className?: string }) {
  return (
    <svg className={`v5-draw ${className}`} viewBox="0 0 320 60" aria-hidden="true">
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
    <svg className={`v5-draw ${className}`} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M26 6 C 22 12, 30 14, 26 20 M36 4 C 32 10, 40 13, 36 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 26 H48 V38 C48 48 40 54 30 54 C20 54 12 48 12 38 Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M48 30 C 58 30, 58 42, 47 42" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 58 H54" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default async function PreviewPage({ params }: { params: Promise<{ lang: string; variant: string }> }) {
  const { lang, variant } = await params;
  if (!isLang(lang) || !VARIANTS.includes(variant as (typeof VARIANTS)[number])) notFound();
  const d = await loadSite();
  const t = uiFor(d.settings.ui, lang);
  const b = d.settings.business;
  const [l1, l2] = addressLines(b, lang);
  const sq = lang === "sq";
  const v = variant === "warm-a" ? "a" : "b";
  const fonts = v === "a" ? `${youngSerif.variable} ${figtree.variable}` : `${fraunces.variable} ${lora.variable}`;

  const hero = pick("event-candle-table");
  const dishes = ["food-risotto-served", "food-mixed-platter", "food-pizza", "food-breakfast-pan"].map(pick).filter(Boolean) as Photo[];
  const space = (slot: string) => d.settings.spaces?.items.find((s) => s.slot === slot);
  const spaceText = (slot: string) => {
    const s = space(slot);
    return s ? tr(s.text, lang) : "";
  };
  const places = [
    { key: "terrace", photo: pick("terrace-planters"), name: sq ? "Taraca" : "The terrace", text: spaceText("terrace") },
    { key: "riverside", photo: null, name: sq ? "Buzë lumit" : "By the river", text: spaceText("riverside") },
    { key: "interior", photo: pick("interior-wood-bar"), name: sq ? "Brenda" : "Inside", text: spaceText("interior") },
  ].filter((p) => p.photo);
  const mosaic = [
    "interior-candlelit-dinner",
    "interior-wood-detail",
    "food-coffee",
    "food-crepes",
    "food-cocktail",
    "food-omelette",
    "food-pasta",
    "food-risotto",
  ]
    .map(pick)
    .filter(Boolean) as Photo[];
  const gallery: GalleryItem[] = mosaic.map((p, i) => ({
    id: i + 1,
    image: { url: `${p.src}-${p.widths[p.widths.length - 1]}.webp`, width: p.width, height: p.height },
    alt: p.alt,
    sort: i,
    visible: true,
  })) as unknown as GalleryItem[];
  const storyPhoto = pick("interior-expedition-wall");
  const tablePhoto = pick("interior-candlelit-dinner");

  return (
    <div className={`v5 v5--${v} ${fonts}`}>
      <section className="v5-hero" aria-labelledby="v5-hero-title">
        {hero ? <PhotoSlot photo={hero} ratio="auto" lang={lang} alt="" decorative priority sizes="100vw" className="v5-hero__img" /> : null}
        <div className="v5-hero__body v5-wrap">
          <p className="v5-label">{sq ? "Pejë, buzë Lumbardhit" : "Peja, on the Lumbardhi"}</p>
          <h1 className="v5-h1" id="v5-hero-title">
            {sq ? "Lumbardhi rrjedh pranë xhamit. Tavolinën e zgjidhni ju." : "The Lumbardhi flows past the glass. You choose the table."}
          </h1>
          <div className="v5-row">
            <Link href={href(lang, "/menu")} className="v5-btn v5-btn--main">
              {sq ? "Shiko menynë" : "See the menu"}
            </Link>
            <a href="#v5-book" className="v5-btn v5-btn--ghost">
              {sq ? "Rezervo" : "Book a table"}
            </a>
          </div>
          <div className="v5-status">
            <OpenBadge hours={d.hours} closures={d.closures} t={t} lang={lang} closes={FACTS.closes} />
          </div>
        </div>
      </section>

      <section className="v5-sec v5-paper" aria-labelledby="v5-food">
        <div className="v5-wrap">
          <CoffeeCup className="v5-draw--cup" />
          <h2 className="v5-h2" id="v5-food">
            {sq ? "Nga kuzhina, drejt në tryezë" : "From the kitchen, straight to the table"}
          </h2>
          <p className="v5-lead">{sq ? "Mëngjes në tigan, pica nga furra, rizoto që vjen me avull. Pak gjëra, të bëra mirë." : "Breakfast in the pan, pizza from the oven, risotto that arrives steaming. A few things, done well."}</p>
          <ul className="v5-dishes">
            {dishes.map((p, i) => (
              <li key={p.file} className={`v5-dish${i === 0 ? " v5-dish--big" : ""}`}>
                <PhotoSlot photo={p} ratio={i === 0 ? "4 / 5" : "1 / 1"} lang={lang} alt="" decorative sizes="(min-width: 1024px) 30vw, 90vw" />
                <p className="v5-cap">{p.alt[lang]}</p>
              </li>
            ))}
          </ul>
          <Link href={href(lang, "/menu")} className="v5-link">
            {sq ? "Menyja e plotë" : "The full menu"}
          </Link>
        </div>
      </section>

      <section className="v5-sec" aria-labelledby="v5-place">
        <div className="v5-wrap">
          <h2 className="v5-h2" id="v5-place">
            {sq ? "Ku do të uleni sot?" : "Where will you sit today?"}
          </h2>
          <div className="v5-places">
            {places.map((p, i) => (
              <article key={p.key} className={`v5-place${i % 2 ? " v5-place--flip" : ""}`}>
                <PhotoSlot photo={p.photo} ratio="4 / 3" lang={lang} alt="" decorative sizes="(min-width: 1024px) 50vw, 100vw" />
                <div className="v5-place__text">
                  <h3 className="v5-h3">{p.name}</h3>
                  <p>{p.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="v5-sec v5-paper" aria-labelledby="v5-mosaic">
        <div className="v5-wrap">
          <h2 className="v5-h2" id="v5-mosaic">
            {sq ? "Një ditë te ne" : "A day with us"}
          </h2>
          <div className="v5-mosaic">
            <Gallery items={gallery} lang={lang} t={t} />
          </div>
        </div>
      </section>

      <section className="v5-sec v5-dark" aria-labelledby="v5-story">
        <div className="v5-wrap v5-split">
          {storyPhoto ? <PhotoSlot photo={storyPhoto} ratio="4 / 5" lang={lang} alt="" sizes="(min-width: 1024px) 40vw, 100vw" className="v5-tilt" /> : null}
          <div>
            <MountainLine className="v5-draw--peaks" />
            <h2 className="v5-h2" id="v5-story">
              {sq ? "Nga shtatë maja, kthim te lumi" : "From seven summits, back to the river"}
            </h2>
            <p className="v5-lead">
              {sq
                ? "Arianit dhe Mrika, baba e bijë nga Peja, u ngjitën në majën më të lartë të çdo kontinenti. Mrika e arriti të fundit në 17 vjeç. Pastaj u kthyen në shtëpi dhe hapën këtë vend buzë Lumbardhit."
                : "Arianit and Mrika, a father and daughter from Peja, climbed the highest peak on every continent. Mrika reached the last one at 17. Then they came home and opened this place on the Lumbardhi."}
            </p>
            <Link href={href(lang, "/story")} className="v5-link v5-link--light">
              {sq ? "Lexoni historinë" : "Read the story"}
            </Link>
          </div>
        </div>
      </section>

      <section className="v5-sec v5-book" id="v5-book" aria-labelledby="v5-book-title">
        <div className="v5-wrap v5-split v5-split--book">
          <div className="v5-card">
            <h2 className="v5-h2" id="v5-book-title">
              {sq ? "Ju ruajmë një tavolinë" : "We'll keep a table for you"}
            </h2>
            <p className="v5-lead">{sq ? "Na thoni kur vini dhe sa veta jeni. Ju konfirmojmë me telefon." : "Tell us when you're coming and how many you are. We confirm by phone."}</p>
            <ReserveForm lang={lang} t={t} hours={d.hours} closures={d.closures} success={tr(d.settings.home.reserveSuccess, lang)} phone={b.phone} phoneE164={b.phoneE164} />
            <p className="v5-or">
              {sq ? "Ose na telefononi: " : "Or call us: "}
              <a href={`tel:${b.phoneE164}`}>{b.phone}</a>
            </p>
          </div>
          {tablePhoto ? <PhotoSlot photo={tablePhoto} ratio="3 / 4" lang={lang} alt="" decorative sizes="(min-width: 1024px) 40vw, 100vw" className="v5-book__img" /> : null}
        </div>
      </section>

      <section className="v5-sec v5-paper" aria-labelledby="v5-find">
        <div className="v5-wrap v5-split">
          <div>
            <h2 className="v5-h2" id="v5-find">
              {sq ? "Na gjeni" : "Find us"}
            </h2>
            <p className="v5-lead">
              {l1}
              <br />
              {l2}
            </p>
            <div className="v5-row">
              <a href={directionsUrl(b)} className="v5-btn v5-btn--main" rel="noopener" target="_blank">
                <Navigation size={18} strokeWidth={STROKE} aria-hidden="true" /> {t.directions}
              </a>
              <a href={`tel:${b.phoneE164}`} className="v5-btn v5-btn--line">
                <Phone size={18} strokeWidth={STROKE} aria-hidden="true" /> {b.phone}
              </a>
            </div>
            <table className="hours v5-hours">
              <tbody>
                <HoursRows hours={d.hours} lang={lang} t={t} />
              </tbody>
            </table>
          </div>
          <MapEmbed lat={b.lat} lng={b.lng} t={t} />
        </div>
      </section>
    </div>
  );
}
