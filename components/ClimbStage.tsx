"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/types";

export type ClimbPeak = {
  slug: string;
  name: string;
  continent: string;
  height: number | null;
  heightLabel: string;
  date: string;
  dateLabel: string;
  photo: ReactNode | null;
  note?: string;
};

/* Ridge drawing: peaks in climb order, left to right, height mapped to y. Valleys sit between them. */
const W = 700;
const H = 300;
const BASE = 286;
const yOf = (m: number) => BASE - ((m - 4000) / 5000) * (BASE - 30);

function ridge(peaks: ClimbPeak[]) {
  const step = W / peaks.length;
  const pts: [number, number][] = [[0, BASE]];
  const tops: [number, number][] = [];
  peaks.forEach((p, i) => {
    const x = step * (i + 0.5);
    const y = yOf(p.height ?? 5000);
    if (i > 0) pts.push([step * i, BASE - 18 - ((i * 7) % 3) * 6]);
    pts.push([x, y]);
    tops.push([x, y]);
  });
  pts.push([W, BASE]);
  // Cumulative length at each point, so we know how far the line has to run to reach each top.
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1];
  const topAt = tops.map((t) => len[pts.findIndex((p) => p[0] === t[0] && p[1] === t[1])] / total);
  return { d: "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join(" L"), tops, topAt, total };
}

/** Share of the pinned scroll the line uses; the rest holds the last frame and the closing line. */
const LINE_SHARE = 0.86;

/**
 * The pinned climb (React Bits-style motion, rebuilt on GSAP so the site ships one animation library).
 * GSAP and ScrollTrigger load only when the section comes near, and never with reduced motion:
 * then CSS shows the plain ordered list instead of this stage.
 */
export function ClimbStage({ peaks, lang, outro, badge, mark, intro }: { peaks: ClimbPeak[]; lang: Lang; outro: string; badge: ReactNode; mark: ReactNode; intro: ReactNode | null }) {
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const heightEl = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(-1);
  const [done, setDone] = useState(false);
  const shown = useRef(0);
  // Memoised: the scroll effect depends on these, and a new array each render would rebuild the pin.
  const { d, tops, topAt, total } = useMemo(() => ridge(peaks), [peaks]);
  const sq = lang === "sq";

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cleanup = () => {};
    let cancelled = false;
    // When an anchor jump was last started (page load with a hash, or a "#reserve" link), see realign below.
    let jumpedAt = location.hash ? 0 : -Infinity;
    const onHash = () => (jumpedAt = performance.now());
    window.addEventListener("hashchange", onHash);
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          ScrollTrigger.create({
            trigger: el,
            start: "top top",
            end: () => `+=${window.innerHeight * peaks.length * 0.75}`,
            pin: true,
            scrub: 0.4,
            onUpdate: (st) => {
              const lp = Math.min(1, st.progress / LINE_SHARE);
              if (line.current) line.current.style.strokeDashoffset = String(total * (1 - lp));
              let a = -1;
              topAt.forEach((t, i) => {
                if (lp >= t - 0.002) a = i;
              });
              setActive(a);
              setDone(st.progress > 0.93);
            },
          });
        }, el);
        cleanup = () => ctx.revert();
        // A smooth jump to an anchor below (bottom bar "Rezervo" -> #reserve) passes this section and loads the pin
        // mid-scroll; the pin then adds its scroll length above the target and the jump stops short. Realign once.
        const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
        if (target && performance.now() - jumpedAt < 3000 && el.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
          requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", onHash);
      io.disconnect();
      cleanup();
    };
  }, [peaks.length, topAt, total]);

  // Count the height up to the new summit (real figures only; a peak without a height shows none).
  useEffect(() => {
    const el = heightEl.current;
    const target = active >= 0 ? peaks[active].height : null;
    if (!el || target == null) return;
    const from = shown.current || Math.max(0, target - 1500);
    const start = performance.now();
    const dur = 700;
    let raf = 0;
    const fmt = (n: number) => n.toLocaleString(sq ? "de-DE" : "en-GB"); // same as formatMeters
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / dur);
      const v = Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3)));
      el.textContent = fmt(v);
      if (k < 1) raf = requestAnimationFrame(tick);
      else shown.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, peaks, sq]);

  const cur = active >= 0 ? peaks[active] : null;

  return (
    <div className="climb-stage" ref={root} aria-hidden="true" data-done={done || undefined}>
      <div className="climb-stage__in">
        <div className="climb-stage__top">
          <p className="climb-stage__count num">
            <span>{cur ? String(active + 1).padStart(2, "0") : "00"}</span> / 07
          </p>
          {badge}
        </div>

        <svg className="climb-ridge" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
          <path className="climb-ridge__base" d={d} />
          <path ref={line} className="climb-ridge__line" d={d} style={{ strokeDasharray: total, strokeDashoffset: total }} />
          {tops.map(([x, y], i) => (
            <g key={peaks[i].slug} className="climb-ridge__peak" data-on={i <= active || undefined} data-cur={i === active || undefined}>
              <circle cx={x} cy={y} r="7" />
              <text x={x} y={y - 16} textAnchor="middle">
                {String(i + 1).padStart(2, "0")}
              </text>
            </g>
          ))}
        </svg>

        <div className="climb-stage__row">
          <div className="climb-cards">
            <div className="climb-card" data-state={active === -1 ? "cur" : "past"} style={{ ["--tilt" as string]: "-5deg" }}>
              {intro ?? <div className="climb-card__none">{mark}</div>}
            </div>
            {peaks.map((p, i) => (
              <div
                key={p.slug}
                className="climb-card"
                data-state={i === active ? "cur" : i < active ? "past" : "next"}
                style={{ ["--tilt" as string]: `${i % 2 ? 4 : -4}deg` }}
              >
                {p.photo ?? (
                  <div className="climb-card__none">
                    {mark}
                    <span className="climb-card__name">{p.name}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="climb-info">
            {cur ? (
              <div key={cur.slug} className="climb-info__in">
                <p className="climb-info__cont">{cur.continent}</p>
                <p className="climb-info__name">{cur.name}</p>
                {cur.height != null ? (
                  <p className="climb-info__height num">
                    <span ref={heightEl}>{cur.heightLabel.replace(/\s?m$/, "")}</span> m
                  </p>
                ) : null}
                <p className="climb-info__date">{cur.dateLabel}</p>
                {cur.note ? <p className="climb-info__date">{cur.note}</p> : null}
              </div>
            ) : (
              <div className="climb-info__in">
                <p className="climb-info__cont">{sq ? "Baba e bijë" : "Father and daughter"}</p>
                <p className="climb-info__name">{sq ? "Shtatë kontinente" : "Seven continents"}</p>
                <p className="climb-info__date">{sq ? "Lëvizni poshtë për t'u ngjitur" : "Scroll down to climb"}</p>
              </div>
            )}
          </div>
        </div>

        <p className="climb-stage__outro">{outro}</p>
      </div>
    </div>
  );
}
