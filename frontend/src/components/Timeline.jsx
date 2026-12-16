import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { mediaUrl } from '../media';

const AUTO_MS = 5000; // time on each milestone before the bar moves on by itself
const SWIPE_PX = 40;

/**
 * Rreth nesh timeline: one large landscape photo (16:9) of ONE milestone (no caption: its date
 * and title are the photo's alt text), and right below it a horizontal year bar. The bar moves on by itself every few seconds
 * (pausing while the pointer or keyboard focus is on it) and the visitor can move it too: click a
 * year, use the arrows, swipe the photo, or the arrow keys. `items`: [{ id?, date, image,
 * focus_x, focus_y, title, text }].
 */
export default function Timeline({ items, title, ariaLabel, label = 'Viti', narrow = false }) {
  const count = items?.length || 0;
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const swipeX = useRef(null);
  const current = Math.min(index, Math.max(count - 1, 0));

  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (count < 2 || held || reduced) return undefined;
    // A manual move restarts the wait, so the visitor always gets a full turn on the chosen year.
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), AUTO_MS);
    return () => clearTimeout(timer);
  }, [current, count, held]);

  if (!count) return null;
  const go = (i) => setIndex((i + count) % count);
  const m = items[current];
  const progress = count > 1 ? current / (count - 1) : 1;

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') go(current + 1);
    else if (e.key === 'ArrowLeft') go(current - 1);
    else return;
    e.preventDefault();
  }

  return (
    <section
      className={`timeline timeline-slide${narrow ? ' is-narrow' : ''}`}
      aria-label={title || ariaLabel}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onKeyDown={onKeyDown}
    >
      {title && <h2 className="timeline-title">{title}</h2>}

      <figure
        className="tl-panel"
        onPointerDown={(e) => {
          swipeX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          const dx = swipeX.current === null ? 0 : e.clientX - swipeX.current;
          swipeX.current = null;
          if (dx <= -SWIPE_PX) go(current + 1);
          else if (dx >= SWIPE_PX) go(current - 1);
        }}
      >
        <div className="tl-photo" key={`photo-${current}`}>
          {m.image ? (
            <img
              src={mediaUrl(m.image)}
              alt={[m.date, m.title].filter(Boolean).join(' – ')}
              decoding="async"
              draggable={false}
              style={{ objectPosition: `${m.focus_x ?? 50}% ${m.focus_y ?? 50}%` }}
            />
          ) : (
            <span className="tl-photo-empty" aria-hidden="true" />
          )}
        </div>
      </figure>

      <div className="tl-bar">
        <button type="button" className="tl-arrow" onClick={() => go(current - 1)} aria-label="‹" disabled={count < 2}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <div className="tl-track" style={{ '--tl-count': count, '--tl-progress': progress }}>
          <span className="tl-line" aria-hidden="true">
            <span className="tl-fill" />
          </span>
          <ol className="tl-years" aria-label={label}>
            {items.map((item, i) => (
              <li key={item.id || i}>
                <button
                  type="button"
                  className={`tl-year${i === current ? ' is-active' : i < current ? ' is-past' : ''}`}
                  aria-current={i === current ? 'step' : undefined}
                  onClick={() => go(i)}
                >
                  <span className="tl-dot" aria-hidden="true" />
                  <span className="tl-year-label">{item.date}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <button type="button" className="tl-arrow" onClick={() => go(current + 1)} aria-label="›" disabled={count < 2}>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
