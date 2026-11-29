"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, X } from "lucide-react";
import { STROKE } from "./Icon";
import { useKosovoStamp } from "@/lib/use-client";
import { tr } from "@/lib/i18n";
import { FACTS } from "@/lib/facts";
import { DAYS, MONTHS } from "@/lib/ui-strings";
import { EVENT_KIND_LABEL, type EventItem, type GalleryItem, type Lang } from "@/lib/types";
import type { T } from "@/lib/site";

/** Google map that only loads after a click (no third-party cookies before consent). */
export function MapEmbed({ lat, lng, t }: { lat: number; lng: number; t: T }) {
  const [on, setOn] = useState(false);
  return (
    <div className="map">
      {on ? (
        <iframe
          title="Google Maps: Seven Summits Lounge"
          src={`https://www.google.com/maps?q=${lat},${lng}&z=16&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <button type="button" className="map__btn" onClick={() => setOn(true)}>
          <svg className="map__grid" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 210 C 90 190, 140 240, 220 200 S 340 150, 400 170" fill="none" stroke="currentColor" strokeWidth="6" />
            <path d="M60 0 L90 300 M200 0 L180 300 M320 0 L340 300 M0 80 L400 60 M0 260 L400 250" stroke="currentColor" strokeWidth="1" />
          </svg>
          <MapPin size={28} strokeWidth={STROKE} aria-hidden="true" />
          <span className="btn btn--light" style={{ pointerEvents: "none" }}>
            {t.loadMap}
          </span>
          <small>{t.mapNote}</small>
        </button>
      )}
    </div>
  );
}

/** Simple gallery grid with an accessible lightbox (keyboard, focus return, swipe). */
export function Gallery({ items, lang, t }: { items: GalleryItem[]; lang: Lang; t: T }) {
  const [idx, setIdx] = useState<number | null>(null);
  const lastBtn = useRef<HTMLButtonElement | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);

  const close = useCallback(() => {
    setIdx(null);
    lastBtn.current?.focus();
  }, []);
  const go = useCallback((d: number) => setIdx((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (idx === null) return;
    closeBtn.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Tab") {
        const box = document.querySelector<HTMLElement>(".lightbox");
        const f = box?.querySelectorAll<HTMLElement>("button");
        if (!f?.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [idx, close, go]);

  const cur = idx === null ? null : items[idx];
  return (
    <>
      <div className="grid">
        {items.map((g, i) => (
          <button
            key={g.id}
            type="button"
            className="grid__btn reveal-img"
            onClick={(e) => {
              lastBtn.current = e.currentTarget;
              setIdx(i);
            }}
            aria-label={`${t.photo} ${i + 1}: ${tr(g.alt, lang)}`}
          >
            <Image
              src={g.image.url}
              alt=""
              width={g.image.width}
              height={g.image.height}
              sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            />
          </button>
        ))}
      </div>
      {cur ? (
        <div
          className="lightbox on-dark"
          role="dialog"
          aria-modal="true"
          aria-label={tr(cur.alt, lang)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          <div className="lightbox__bar">
            <span className="num">
              {idx! + 1} / {items.length}
            </span>
            <button type="button" ref={closeBtn} className="iconbtn" onClick={close} aria-label={t.close}>
              <X size={20} strokeWidth={STROKE} aria-hidden="true" />
            </button>
          </div>
          <div className="lightbox__stage" onClick={(e) => e.target === e.currentTarget && close()}>
            <Image src={cur.image.url} alt={tr(cur.alt, lang)} width={cur.image.width} height={cur.image.height} sizes="100vw" />
          </div>
          <div className="lightbox__nav">
            <button type="button" className="iconbtn" onClick={() => go(-1)} aria-label={t.previous}>
              <ChevronLeft size={20} strokeWidth={STROKE} aria-hidden="true" />
            </button>
            <button type="button" className="iconbtn" onClick={() => go(1)} aria-label={t.next}>
              <ChevronRight size={20} strokeWidth={STROKE} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Kosovo local "YYYY-MM-DDTHH:MM" to a UTC Date (handles summer time). */
function kosovoToUtc(local: string): Date {
  const guess = new Date(local + ":00Z");
  const shown = new Date(guess.toLocaleString("sv-SE", { timeZone: "Europe/Belgrade" }).replace(" ", "T") + "Z");
  return new Date(guess.getTime() - (shown.getTime() - guess.getTime()));
}

/** A one-event calendar file in UTC (RFC 5545), 3 hours long by default. */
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

/** Events list. Past events disappear automatically, even on a cached page. */
export function EventsList({ events, lang, t, title, label }: { events: EventItem[]; lang: Lang; t: T; title: string; label: string }) {
  const now = useKosovoStamp();
  // Keep an event listed until 6 hours after it starts (the night is still on).
  const upcoming = events.filter((e) => {
    if (!now) return true;
    const end = new Date(new Date(e.starts_at + ":00Z").getTime() + 6 * 3600 * 1000).toISOString().slice(0, 16);
    return end >= now;
  });
  if (!upcoming.length) return null;
  return (
    <section className="section section--dark on-dark" id="evenings" aria-labelledby="evenings-title">
      <div className="wrap">
        <p className="label">{label}</p>
        <h2 className="h2" id="evenings-title" style={{ marginBottom: 48 }}>
          {title}
        </h2>
        <ul className="events">
          {upcoming.map((e) => {
            const [d, time] = e.starts_at.split("T");
            const [y, m, day] = d.split("-").map(Number);
            const wd = (new Date(Date.UTC(y, m - 1, day)).getUTCDay() + 6) % 7;
            return (
              <li key={e.id} className="event reveal">
                <div className="event__date">
                  <div className="event__day">{day}</div>
                  <div>
                    {MONTHS[m - 1][lang]} {y}
                  </div>
                  <div className="muted">
                    {DAYS[wd][lang]}, {t.eventAt} {time}
                  </div>
                </div>
                <div>
                  <p className="tagline">{EVENT_KIND_LABEL[e.kind ?? "evening"][lang]}</p>
                  <h3 className="h3">{tr(e.title, lang)}</h3>
                  {tr(e.description, lang) ? (
                    <p className="muted" style={{ marginTop: 12, maxWidth: "38em" }}>
                      {tr(e.description, lang)}
                    </p>
                  ) : null}
                  <p className="event__links">
                    <a href={`?date=${d}#reserve`} className="btn btn--reserve">
                      {lang === "sq" ? "Rezervo" : "Book"}
                    </a>
                    <a href={icsHref(e, lang)} download={`seven-summits-${d}.ics`} className="textlink">
                      {lang === "sq" ? "Shto në kalendar" : "Add to calendar"}
                    </a>
                  </p>
                </div>
                {e.poster ? (
                  <div className="frame event__poster">
                    <Image
                      src={e.poster.url}
                      alt={tr(e.alt, lang) || tr(e.title, lang)}
                      width={e.poster.width}
                      height={e.poster.height}
                      sizes="(min-width: 768px) 200px, 100vw"
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
