"use client";

import { useEffect, useState } from "react";
import { openState, type OpenState } from "@/lib/hours";
import type { Closure, Hours } from "@/lib/types";
import type { T } from "@/lib/site";

/** "Open now" reads the hours and closures from content/site.json, in Kosovo time. Rendered after mount so cached pages stay correct. */
export function OpenBadge({ hours, closures, t, lang, closes }: { hours: Hours[]; closures: Closure[]; t: T; lang: "sq" | "en"; closes: string }) {
  const [s, setS] = useState<OpenState | null>(null);
  useEffect(() => {
    const tick = () => setS(openState(hours, closures));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [hours, closures]);
  if (!s) return <span className="hero__status" aria-hidden="true" />;
  return (
    <p className="hero__status" aria-live="polite">
      <span className="badge" data-open={s.open}>
        <span className="badge__dot" aria-hidden="true" />
        {s.open ? `${t.openNow}, ${lang === "sq" ? "mbyll në" : "closes at"} ${closes}` : t.closedNow}
      </span>
      {s.open ? null : <span>{s.today ? `${t.today} ${s.today.opens} - ${s.today.closes}` : t.closedToday}</span>}
    </p>
  );
}

/** Fades sections in once as they enter the viewport. Skipped entirely for reduced motion. */
export function RevealObserver() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.is-in), .reveal-img:not(.is-in)"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}

/**
 * The Ascent: 0 m at the top of the page, 8,848 m at the reservation section.
 * A thin progress line with a number. Hidden below 1280 px wide.
 */
export function AltitudeIndicator({ label, lang }: { label: string; lang: "sq" | "en" }) {
  const [p, setP] = useState(0);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const target = document.getElementById("reserve");
      if (!target) return;
      const end = target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.35;
      setP(Math.max(0, Math.min(1, end > 0 ? window.scrollY / end : 1)));
      const probe = document.elementFromPoint(window.innerWidth - 24, window.innerHeight / 2);
      setDark(!!probe?.closest(".section--dark, .hero, .footer"));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  const meters = Math.round(p * 8848);
  return (
    <div className="alt" data-dark={dark} aria-hidden="true">
      <span className="alt__val">{meters.toLocaleString(lang === "sq" ? "de-DE" : "en-GB")} m</span>
      <div className="alt__track">
        <div className="alt__fill" style={{ ["--p" as string]: p }} />
      </div>
      <span className="alt__val">{label}</span>
    </div>
  );
}
