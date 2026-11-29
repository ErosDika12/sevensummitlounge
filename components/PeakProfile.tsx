"use client";

import { useEffect, useRef, useState } from "react";
import type { Lang, Peak } from "@/lib/types";

/**
 * The seven summits as one ridgeline, summit heights drawn to scale.
 * The shoulders between summits are illustrative; the heights and order are real.
 * The line draws itself once when it scrolls into view (static for reduced motion).
 */
const W = 1000;
const H = 260;
const BASE = 236;
const MAXH = 196; // px for 8,848 m
const X0 = 64; // room for the scale labels

export function PeakProfile({ peaks, lang, caption }: { peaks: Peak[]; lang: Lang; caption: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      el.classList.add("is-static");
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const n = peaks.length;
  const step = (W - X0) / n;
  const y = (m: number) => BASE - (m / 8848) * MAXH;
  const summits = peaks.map((p, i) => ({ p, x: X0 + step * (i + 0.5), y: y(p.height_m) }));

  // Ridgeline: valley, shoulder, summit, shoulder, valley ... (deterministic, no randomness).
  let d = `M0 ${BASE} L${X0} ${BASE}`;
  summits.forEach((s, i) => {
    const left = X0 + step * i;
    const valley = BASE - 18 - (i % 3) * 6;
    const h = BASE - s.y;
    d += ` L${left + step * 0.12} ${valley}`;
    d += ` L${s.x - step * 0.22} ${BASE - h * 0.48}`;
    d += ` L${s.x - step * 0.1} ${BASE - h * 0.62}`;
    d += ` L${s.x} ${s.y}`;
    d += ` L${s.x + step * 0.12} ${BASE - h * 0.7}`;
    d += ` L${s.x + step * 0.26} ${BASE - h * 0.42}`;
  });
  d += ` L${W} ${BASE}`;

  const fmt = (m: number) => m.toLocaleString(lang === "sq" ? "de-DE" : "en-GB");

  return (
    <figure className="profile">
      <div className="profile__scroll">
        <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className={`profile__svg${drawn ? " is-drawn" : ""}`} role="img" aria-labelledby="profile-cap">
          <line x1="0" x2={W} y1={BASE} y2={BASE} className="profile__base" />
          {[2000, 4000, 6000, 8000].map((m) => (
            <g key={m} className="profile__grid">
              <line x1="0" x2={W} y1={y(m)} y2={y(m)} />
              <text x="4" y={y(m) - 4}>{fmt(m)} m</text>
            </g>
          ))}
          <path d={d} className="profile__ridge" pathLength={1} />
          {summits.map((s, i) => (
            <g key={s.p.id} className="profile__summit" style={{ ["--i" as string]: i }}>
              <circle cx={s.x} cy={s.y} r={i === n - 1 ? 4.5 : 3.5} className={i === n - 1 ? "is-last" : undefined} />
              <text x={s.x} y={s.y - 26} textAnchor="middle" className="profile__name">
                {s.p.peak}
              </text>
              <text x={s.x} y={s.y - 11} textAnchor="middle" className="profile__h">
                {fmt(s.p.height_m)} m{s.p.year ? ` · ${s.p.year}` : ""}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <figcaption id="profile-cap" className="profile__cap">
        {caption}
      </figcaption>
    </figure>
  );
}
