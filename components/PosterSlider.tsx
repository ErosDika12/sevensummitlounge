"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { STROKE } from "./Icon";
import { useKosovoStamp } from "@/lib/use-client";
import { href, tr } from "@/lib/i18n";
import { FACTS } from "@/lib/facts";
import { DAYS, MONTHS } from "@/lib/ui-strings";
import { EVENT_KIND_LABEL, type EventItem, type ImageRef, type Lang } from "@/lib/types";
import type { T } from "@/lib/site";

const SLIDE_MS = 5000;
const REDUCED = "(prefers-reduced-motion: reduce)";

type PosterEvent = EventItem & { poster: ImageRef };

/** Kosovo local "YYYY-MM-DDTHH:MM" to a UTC Date (handles summer time). Same as Widgets. */
function kosovoToUtc(local: string): Date {
  const guess = new Date(local + ":00Z");
  const shown = new Date(guess.toLocaleString("sv-SE", { timeZone: "Europe/Belgrade" }).replace(" ", "T") + "Z");
  return new Date(guess.getTime() - (shown.getTime() - guess.getTime()));
}

/** A one-event calendar file in UTC (RFC 5545), 3 hours long by default. Same as Widgets. */
function icsHref(e: EventItem, lang: Lang): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const start = kosovoToUtc(e.starts_at);
  const end = new Date(start.getTime() + 3 * 3600 * 1000);
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Seven Summits Lounge//EN",
    "BEGIN:VEVENT",
    `UID:event-${e.id}@sevensummitslounge`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${esc(tr(e.title, lang)).slice(0, 60)}`,
    `LOCATION:${esc(`Seven Summits Lounge, ${FACTS.street}, Pejë`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

/** Same rule as EventsList: an event stays listed until 6 hours after it starts. */
function isListed(e: EventItem, now: string | null): boolean {
  if (!now) return true;
  const end = new Date(new Date(e.starts_at + ":00Z").getTime() + 6 * 3600 * 1000).toISOString().slice(0, 16);
  return end >= now;
}

/** Date parts for an event, in the words of the chosen language. */
function when(e: EventItem, lang: Lang) {
  const [ymd, time] = e.starts_at.split("T");
  const [y, m, day] = ymd.split("-").map(Number);
  const wd = (new Date(Date.UTC(y, m - 1, day)).getUTCDay() + 6) % 7;
  return { ymd, time, day, year: y, month: MONTHS[m - 1][lang], weekday: DAYS[wd][lang] };
}

const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const reducedNow = () => window.matchMedia(REDUCED).matches;
const reducedServer = () => false;

/**
 * The Events section: a poster slider for events with a poster, a plain list for the rest.
 * Past events disappear in the browser, so a cached page stays correct.
 * Rituals and the seasonal board are passed as children and shown in the same section.
 */
export function EventsSection({
  events,
  lang,
  t,
  title,
  label,
  children,
}: {
  events: EventItem[];
  lang: Lang;
  t: T;
  title: string;
  label: string;
  children?: ReactNode;
}) {
  const now = useKosovoStamp();
  const upcoming = events.filter((e) => isListed(e, now));
  const posters = upcoming.filter((e): e is PosterEvent => !!e.poster);
  const rows = upcoming.filter((e) => !e.poster);
  if (!upcoming.length && !children) return null;
  return (
    <section className="home-events" id="evenings">
      <div className="home-wrap">
        {upcoming.length ? (
          <>
            <p className="home-label">{label}</p>
            <h2 className="home-h2" id="home-evenings-title">
              {title}
            </h2>
            {posters.length ? <PosterSlider posters={posters} lang={lang} t={t} label={title} /> : null}
            {rows.length ? (
              <ul className="home-ev-list">
                {rows.map((e) => {
                  const w = when(e, lang);
                  return (
                    <li key={e.id} className="home-ev">
                      <div className="home-ev__date">
                        <span className="home-ev__day">{w.day}</span>
                        <span>
                          {w.month} {w.year}
                        </span>
                        <span className="home-muted">
                          {w.weekday}, {t.eventAt} {w.time}
                        </span>
                      </div>
                      <div>
                        <p className="home-tag">{EVENT_KIND_LABEL[e.kind ?? "evening"][lang]}</p>
                        <h3 className="home-h3">{tr(e.title, lang)}</h3>
                        {tr(e.description, lang) ? <p className="home-body">{tr(e.description, lang)}</p> : null}
                        <p className="home-links">
                          <a href={`${href(lang, "/")}?date=${w.ymd}#reserve`} className="home-btn home-btn--main">
                            {lang === "sq" ? "Rezervo" : "Book"}
                          </a>
                          <a href={icsHref(e, lang)} download={`seven-summits-${w.ymd}.ics`} className="home-textlink">
                            {lang === "sq" ? "Shto në kalendar" : "Add to calendar"}
                          </a>
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </>
        ) : null}
        {children}
      </div>
    </section>
  );
}

function PosterSlider({ posters, lang, t, label }: { posters: PosterEvent[]; lang: Lang; t: T; label: string }) {
  const n = posters.length;
  const [idx, setIdx] = useState(0);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [touch, setTouch] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const reduce = useSyncExternalStore(subscribeReduced, reducedNow, reducedServer);
  const dialog = useRef<HTMLDialogElement>(null);
  const active = idx < n ? idx : 0;
  const paused = hover || focus || touch || openId !== null;
  const go = (step: number) => setIdx((i) => (i + step + n) % n);

  // Auto-advance every 5 s; never when the visitor asks for reduced motion, and never while the guest is interacting.
  useEffect(() => {
    if (paused || reduce || n < 2) return;
    const id = window.setInterval(() => setIdx((i) => (i + 1) % n), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [paused, reduce, n]);

  useEffect(() => {
    const dlg = dialog.current;
    if (!dlg) return;
    if (openId !== null && !dlg.open) dlg.showModal();
    if (openId === null && dlg.open) dlg.close();
  }, [openId]);

  const ev = posters.find((e) => e.id === openId) ?? posters[active];
  const evWhen = when(ev, lang);
  const kind = EVENT_KIND_LABEL[ev.kind ?? "evening"][lang];
  const bookHref = `${href(lang, "/")}?date=${evWhen.ymd}#reserve`;

  return (
    <>
      <div
        className="home-slider"
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false);
        }}
        onTouchStart={() => setTouch(true)}
        onTouchEnd={() => setTouch(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(-1);
          if (e.key === "ArrowRight") go(1);
        }}
      >
        <div className="home-slider__stage">
          {posters.map((e, i) => {
            const w = when(e, lang);
            return (
              <div
                key={e.id}
                className="home-slide"
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} ${t.fytOf} ${n}`}
                data-active={i === active}
              >
                <button type="button" className="home-poster" onClick={() => setOpenId(e.id)} aria-haspopup="dialog">
                  <Image
                    src={e.poster.url}
                    alt={tr(e.alt, lang) || tr(e.title, lang)}
                    fill
                    sizes="(min-width: 768px) 340px, 80vw"
                    style={{ objectFit: "cover" }}
                  />
                </button>
                <div className="home-slide__text">
                  <p className="home-tag">{EVENT_KIND_LABEL[e.kind ?? "evening"][lang]}</p>
                  <h3 className="home-h3">{tr(e.title, lang)}</h3>
                  <p className="home-muted">
                    {w.weekday}, {w.day} {w.month} {w.year}, {t.eventAt} {w.time}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        {n > 1 ? (
          <div className="home-slider__controls">
            <button type="button" className="home-iconbtn" onClick={() => go(-1)} aria-label={t.previous}>
              <ChevronLeft size={20} strokeWidth={STROKE} aria-hidden="true" />
            </button>
            <div className="home-dots">
              {posters.map((e, i) => (
                <button
                  key={e.id}
                  type="button"
                  className="home-dot"
                  aria-label={`${i + 1} ${t.fytOf} ${n}`}
                  aria-current={i === active ? "true" : undefined}
                  onClick={() => setIdx(i)}
                />
              ))}
            </div>
            <button type="button" className="home-iconbtn" onClick={() => go(1)} aria-label={t.next}>
              <ChevronRight size={20} strokeWidth={STROKE} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      <dialog
        ref={dialog}
        className="home-dialog"
        aria-labelledby="home-dialog-title"
        onClose={() => setOpenId(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpenId(null);
        }}
      >
        <div className="home-dialog__in">
          <button type="button" className="home-dialog__close" onClick={() => setOpenId(null)} aria-label={t.close}>
            <X size={20} strokeWidth={STROKE} aria-hidden="true" />
          </button>
          <div className="home-dialog__grid">
            <div className="home-dialog__poster">
              <Image
                src={ev.poster.url}
                alt={tr(ev.alt, lang) || tr(ev.title, lang)}
                width={ev.poster.width}
                height={ev.poster.height}
                sizes="(min-width: 768px) 320px, 70vw"
              />
            </div>
            <div>
              <p className="home-tag">{kind}</p>
              <h2 className="home-h2 home-dialog__title" id="home-dialog-title">
                {tr(ev.title, lang)}
              </h2>
              <p className="home-meta">
                {evWhen.weekday}, {evWhen.day} {evWhen.month} {evWhen.year}, {t.eventAt} {evWhen.time}
              </p>
              {tr(ev.description, lang) ? <p className="home-body">{tr(ev.description, lang)}</p> : null}
              <div className="home-row">
                <a href={bookHref} className="home-btn home-btn--main" onClick={() => setOpenId(null)}>
                  {lang === "sq" ? "Rezervo" : "Book"}
                </a>
                <a href={icsHref(ev, lang)} download={`seven-summits-${evWhen.ymd}.ics`} className="home-btn home-btn--line">
                  {lang === "sq" ? "Shto në kalendar" : "Add to calendar"}
                </a>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
