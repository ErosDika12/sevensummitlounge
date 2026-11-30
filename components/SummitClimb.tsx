import Link from "next/link";
import "./climb.css";
import { ClimbStage, type ClimbPeak } from "./ClimbStage";
import { CardPhoto } from "./Card";
import { CLIMB } from "@/lib/climb";
import { formatDate, formatMeters, href, tr } from "@/lib/i18n";
import { photosFor, type Photo } from "@/lib/media";
import type { Lang, Peak } from "@/lib/types";

/** Small mountain mark used in the badge and on summits that have no photo yet. */
export function MountainMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 32" aria-hidden="true">
      <path d="M2 30 L17 8 L24 18 L31 4 L46 30 Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M27 11 L31 4 L35 11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

/** Slow-turning circular text around the mountain mark (React Bits CircularText idea, drawn as one SVG). */
export function ClimbBadge({ lang, className = "" }: { lang: Lang; className?: string }) {
  const text = lang === "sq" ? "SHTATË MAJA · NJË FAMILJE · PEJË · " : "SEVEN SUMMITS · ONE FAMILY · PEJA · ";
  return (
    <div className={`climb-badge ${className}`} aria-hidden="true">
      <svg className="climb-badge__ring" viewBox="0 0 100 100">
        <defs>
          <path id={`climb-ring-${lang}`} d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
        </defs>
        <text>
          <textPath href={`#climb-ring-${lang}`} textLength="238" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </svg>
      <MountainMark className="climb-badge__mark" />
    </div>
  );
}

/**
 * The seven summits: a pinned climb where an orange line runs through the peaks in the real order.
 * The ordered list below is the real content (screen readers, no JS, reduced motion);
 * the animated stage is drawn on top of it for everyone else.
 */
export function SummitClimb({ peaks, lang, intro, showStoryLink = true, id = "climb" }: { peaks: Peak[]; lang: Lang; intro?: Photo | null; showStoryLink?: boolean; id?: string }) {
  const sq = lang === "sq";
  const summitPhotos = photosFor("summit");
  const data: ClimbPeak[] = CLIMB.map((c) => {
    const p = peaks.find((x) => x.peak === c.peak);
    const photo = summitPhotos.find((x) => x.file.startsWith(`summit-${c.slug}`)) ?? null;
    return {
      slug: c.slug,
      name: sq ? c.sq : c.peak,
      continent: p ? tr(p.continent, lang) : "",
      height: p?.height_m ?? null,
      heightLabel: p ? formatMeters(p.height_m, lang) : "",
      date: c.date,
      dateLabel: formatDate(c.date, lang),
      note: c.slug === "carstensz" ? (sq ? "Maja e fundit. Mrika ishte 17 vjeçe." : "The last summit. Mrika was 17.") : undefined,
      photo: photo ? <CardPhoto photo={photo} lang={lang} sizes="(min-width: 768px) 280px, 40vw" /> : null,
    };
  });
  const title = sq ? "Shtatë majat" : "The seven summits";
  const outro = sq ? "...e pastaj kthim te lumi" : "...and then back to the river";

  return (
    <section className="climb" id={id} aria-labelledby={`${id}-title`}>
      <div className="climb__head">
        <p className="climb__label">{sq ? "29 janar 2018, 15 gusht 2019" : "29 January 2018 to 15 August 2019"}</p>
        <h2 className="climb__title split" id={`${id}-title`}>
          {title}
        </h2>
        <p className="climb__lead">
          {sq
            ? "Arianit dhe Mrika, baba e bijë nga Peja, u ngjitën në majën më të lartë të çdo kontinenti. Kjo është rruga, me radhë."
            : "Arianit and Mrika, a father and daughter from Peja, climbed the highest peak on every continent. This is the route, in order."}
        </p>
      </div>

      <ClimbStage
        peaks={data}
        lang={lang}
        outro={outro}
        badge={<ClimbBadge lang={lang} />}
        mark={<MountainMark className="climb-card__mark" />}
        intro={intro ? <CardPhoto photo={intro} lang={lang} decorative sizes="(min-width: 768px) 280px, 40vw" /> : null}
      />

      <ol className="climb-list">
        {data.map((p, i) => (
          <li key={p.slug} className="climb-list__item">
            <span className="climb-list__no" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <h3 className="climb-list__name">{p.name}</h3>
              <p className="climb-list__meta">
                {p.continent ? <>{p.continent} · </> : null}
                {p.heightLabel ? (
                  <>
                    <span className="num">{p.heightLabel}</span> ·{" "}
                  </>
                ) : null}
                <time dateTime={p.date}>{p.dateLabel}</time>
              </p>
              {p.note ? <p className="climb-list__meta">{p.note}</p> : null}
            </div>
          </li>
        ))}
      </ol>

      <div className="climb__end">
        <p className="climb__outro">{outro}</p>
        {showStoryLink ? (
          <Link href={href(lang, "/story")} className="climb__link">
            {sq ? "Lexoni historinë" : "Read the story"}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
