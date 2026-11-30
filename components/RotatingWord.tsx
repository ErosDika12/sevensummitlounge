"use client";

import { useEffect, useState } from "react";

/**
 * A word that changes every few seconds, letter by letter (the React Bits RotatingText idea, rebuilt with
 * CSS so the hero loads no animation library). Screen readers get the full list once; with reduced motion
 * the first word simply stays.
 */
export function RotatingWord({ words, className = "", interval = 2600 }: { words: string[]; className?: string; interval?: number }) {
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setI((n) => {
        setPrev(n);
        return (n + 1) % words.length;
      });
    }, interval);
    return () => window.clearInterval(id);
  }, [words.length, interval]);

  const letters = (w: string) => Array.from(w);

  return (
    <span className={`rotword ${className}`}>
      <span className="sr-only">{words.join(", ")}</span>
      <span className="rotword__box" aria-hidden="true">
        {prev !== null ? (
          <span key={`out-${prev}-${i}`} className="rotword__word rotword__word--out">
            {letters(words[prev]).map((c, k) => (
              <span key={k} className="rotword__ch" style={{ animationDelay: `${k * 25}ms` }}>
                {c}
              </span>
            ))}
          </span>
        ) : null}
        <span key={`in-${i}`} className={`rotword__word${prev !== null ? " rotword__word--in" : ""}`}>
          {letters(words[i]).map((c, k) => (
            <span key={k} className="rotword__ch" style={{ animationDelay: `${120 + k * 25}ms` }}>
              {c}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
