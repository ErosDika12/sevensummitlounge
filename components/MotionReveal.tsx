"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Two small entrance effects, both skipped with reduced motion and invisible without JS:
 * - `.split` headings: words rise into place one after another (split-text reveal).
 * - card grids and the photo gallery: items fade and slide up with a 0.08s stagger.
 * Plain IntersectionObserver + CSS transitions, so no animation library is loaded for this.
 */
export function MotionReveal() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 },
    );

    document.querySelectorAll<HTMLElement>(".split:not([data-split])").forEach((h) => {
      if (h.children.length) return; // only plain-text headings
      const words = (h.textContent ?? "").trim().split(/\s+/);
      h.setAttribute("data-split", "");
      h.textContent = "";
      words.forEach((w, i) => {
        const outer = document.createElement("span");
        outer.className = "split__w";
        const inner = document.createElement("span");
        inner.className = "split__i";
        inner.style.setProperty("--i", String(i));
        inner.textContent = w;
        outer.appendChild(inner);
        h.appendChild(outer);
        if (i < words.length - 1) h.appendChild(document.createTextNode(" "));
      });
      io.observe(h);
    });

    document.querySelectorAll<HTMLElement>(".cardgrid:not(.stagger), .home-mosaic .grid:not(.stagger)").forEach((g) => {
      if (g.getBoundingClientRect().top < window.innerHeight * 0.9) return; // already on screen: leave it be
      Array.from(g.children).forEach((c, i) => (c as HTMLElement).style.setProperty("--i", String(i)));
      g.classList.add("stagger");
      io.observe(g);
    });

    return () => io.disconnect();
  }, [path]);
  return null;
}
