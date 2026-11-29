"use client";

import Image from "next/image";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight, LayoutGrid, Search, SearchX, X } from "lucide-react";
import { CategoryIcon, STROKE } from "./Icon";
import { formatPrice, tr } from "@/lib/i18n";
import { ALLERGEN_LABEL, type Category, type ImageRef, type ItemTag, type Lang, type MenuItem } from "@/lib/types";
import type { T } from "@/lib/site";
import "./menu.css";

const FILTERS: ItemTag[] = ["vegetarian", "vegan", "no_pork", "gluten_free", "spicy", "breakfast"];
const SHOWN_TAGS: ItemTag[] = ["vegetarian", "vegan", "no_pork", "gluten_free", "spicy", "signature"];

/** Lowercase and strip accents so "ç", "ë" and "e" all match. */
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function MenuBrowser({ categories, items, lang, t }: { categories: Category[]; items: MenuItem[]; lang: Lang; t: T }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<number | "all">("all");
  const [filters, setFilters] = useState<ItemTag[]>([]);
  const dq = useDeferredValue(q);
  const tagLabel = (tag: ItemTag) => t[`tag_${tag}` as keyof T];

  // Lightbox: index into `photos` (the filtered dishes that have a photo), or null when closed.
  const [lb, setLb] = useState<number | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const isOpen = lb !== null;

  const matches = useMemo(() => {
    const needle = norm(dq.trim());
    return items.filter((i) => {
      if (cat !== "all" && i.category_id !== cat) return false;
      for (const f of filters) {
        if (f === "vegetarian" ? !(i.tags.includes("vegetarian") || i.tags.includes("vegan")) : !i.tags.includes(f)) return false;
      }
      if (!needle) return true;
      const hay = norm([i.name.sq, i.name.en, i.description.sq, i.description.en, ...i.tags.map((x) => t[`tag_${x}` as keyof T] ?? "")].join(" "));
      return needle.split(/\s+/).every((w) => hay.includes(w));
    });
  }, [items, cat, filters, dq, t]);

  const usedCats = categories.filter((c) => items.some((i) => i.category_id === c.id));
  const groups = usedCats.map((c) => ({ c, list: matches.filter((i) => i.category_id === c.id) })).filter((g) => g.list.length);
  const hasFilters = !!(q || filters.length || cat !== "all");

  // Photos in on-screen order, so swiping in the lightbox walks the filtered list.
  const photos = groups.flatMap(({ list }) => list).filter((i): i is MenuItem & { image: ImageRef } => i.image !== null);
  const photoIndex = new Map(photos.map((p, k): [number, number] => [p.id, k]));
  const cur = lb !== null ? photos[lb] : undefined;

  useEffect(() => {
    if (isOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      dialogRef.current?.focus();
      return () => {
        document.body.style.overflow = prev;
      };
    }
    returnFocus.current?.focus();
    returnFocus.current = null;
    return undefined;
  }, [isOpen]);

  const openAt = (k: number) => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setLb(k);
  };
  const close = () => setLb(null);
  const step = (d: number) => setLb((k) => (k === null ? null : Math.min(photos.length - 1, Math.max(0, k + d))));

  const onDialogKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "Tab") {
      // Focus trap: keep Tab and Shift+Tab inside the dialog.
      const nodes = Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? []);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const onSwipeStart = (e: TouchEvent<HTMLDivElement>) => {
    const p = e.touches[0];
    swipeStart.current = { x: p.clientX, y: p.clientY };
  };
  const onSwipeEnd = (e: TouchEvent<HTMLDivElement>) => {
    const s = swipeStart.current;
    swipeStart.current = null;
    if (!s) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - s.x;
    const dy = p.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  };

  // Changing tab or filter replays a short CSS fade (not on every keystroke; off for reduced motion).
  const viewKey = `${cat}|${filters.join(",")}`;

  return (
    <>
      <div className="menubar">
        <div className="wrap">
          <div className="search" role="search">
            <Search size={18} strokeWidth={STROKE} aria-hidden="true" />
            <label htmlFor="menu-q" className="sr-only">
              {t.searchMenu}
            </label>
            <input
              id="menu-q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.searchPlaceholder}
              autoComplete="off"
              enterKeyHint="search"
            />
            {q ? (
              <button type="button" className="search__clear" onClick={() => setQ("")} aria-label={t.clearFilters}>
                <X size={18} strokeWidth={STROKE} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <div className="tabs" role="tablist" aria-label={t.navMenu}>
            <button type="button" role="tab" className="tab" aria-selected={cat === "all"} onClick={() => setCat("all")}>
              <LayoutGrid size={22} strokeWidth={STROKE} aria-hidden="true" />
              {t.allCategories}
            </button>
            {usedCats.map((c) => (
              <button key={c.id} type="button" role="tab" className="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}>
                <CategoryIcon name={c.icon} size={22} />
                {tr(c.name, lang)}
              </button>
            ))}
          </div>
          <div className="chips" role="group" aria-label={t.filters}>
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className="chip"
                aria-pressed={filters.includes(f)}
                onClick={() => setFilters((x) => (x.includes(f) ? x.filter((y) => y !== f) : [...x, f]))}
              >
                {tagLabel(f)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="wrap menulist">
        <p className="sr-only" aria-live="polite">
          {matches.length} {t.results}
        </p>
        <div key={viewKey} className="fade-in">
          {groups.length ? (
            groups.map(({ c, list }) => (
              <section key={c.id} className="menucat" aria-labelledby={`cat-${c.id}`}>
                <h2 id={`cat-${c.id}`}>
                  <CategoryIcon name={c.icon} size={24} />
                  {tr(c.name, lang)}
                </h2>
                <ul className="mitems">
                  {list.map((i) => (
                    <li key={i.id} className="mitem" data-out={i.sold_out}>
                      {i.image ? (
                        <div className="mitem__img">
                          <button
                            type="button"
                            className="mitem__imgbtn"
                            onClick={() => openAt(photoIndex.get(i.id) ?? 0)}
                            aria-haspopup="dialog"
                            aria-label={`${tr(i.name, lang)} (${t.photo})`}
                          >
                            <Image src={i.image.url} alt="" width={i.image.width} height={i.image.height} sizes="(min-width: 900px) 420px, 100vw" />
                          </button>
                        </div>
                      ) : null}
                      <div className="mitem__body">
                        <div className="mitem__line">
                          <span className="mitem__name">{tr(i.name, lang)}</span>
                          {i.price_cents !== null ? (
                            <>
                              <span className="mitem__leader" aria-hidden="true" />
                              <span className="mitem__price">{formatPrice(i.price_cents, lang)}</span>
                            </>
                          ) : null}
                        </div>
                        {tr(i.description, lang) ? <p className="mitem__desc">{tr(i.description, lang)}</p> : null}
                        {i.sold_out || i.tags.some((x) => SHOWN_TAGS.includes(x)) ? (
                          <div className="tags">
                            {i.sold_out ? <span className="tag tag--out">{t.soldOut}</span> : null}
                            {i.tags
                              .filter((x) => SHOWN_TAGS.includes(x))
                              .map((x) => (
                                <span key={x} className="tag">
                                  {tagLabel(x)}
                                </span>
                              ))}
                          </div>
                        ) : null}
                        {i.allergens?.length ? (
                          <div className="tags tags--alg">
                            <span className="mitem__alg-label">{lang === "sq" ? "Alergjenë:" : "Allergens:"}</span>
                            {i.allergens.map((a) => (
                              <span key={a} className="tag tag--alg">
                                {ALLERGEN_LABEL[a][lang]}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <div className="empty">
              <SearchX size={32} strokeWidth={STROKE} aria-hidden="true" />
              <p className="h3">{t.noResults}</p>
              <p className="muted">{t.noResultsHint}</p>
              {hasFilters ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setQ("");
                    setFilters([]);
                    setCat("all");
                  }}
                >
                  {t.clearFilters}
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {cur ? (
        <div ref={dialogRef} className="lb" role="dialog" aria-modal="true" aria-label={tr(cur.name, lang)} tabIndex={-1} onKeyDown={onDialogKey}>
          <button type="button" className="lb__close" onClick={close} aria-label={t.close}>
            <X size={22} strokeWidth={STROKE} aria-hidden="true" />
          </button>
          <button type="button" className="lb__nav lb__nav--prev" onClick={() => step(-1)} aria-label={t.previous}>
            <ChevronLeft size={24} strokeWidth={STROKE} aria-hidden="true" />
          </button>
          <div className="lb__stage" onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd}>
            <Image
              key={cur.id}
              src={cur.image.url}
              alt={tr(cur.name, lang)}
              width={cur.image.width}
              height={cur.image.height}
              sizes="100vw"
              className="lb__img"
            />
          </div>
          <button type="button" className="lb__nav lb__nav--next" onClick={() => step(1)} aria-label={t.next}>
            <ChevronRight size={24} strokeWidth={STROKE} aria-hidden="true" />
          </button>
          <p className="lb__cap">
            <span className="lb__name">{tr(cur.name, lang)}</span>
            <span className="lb__meta">
              {cur.price_cents !== null ? `${formatPrice(cur.price_cents, lang)} · ` : ""}
              {(lb ?? 0) + 1} / {photos.length}
            </span>
          </p>
        </div>
      ) : null}
    </>
  );
}
