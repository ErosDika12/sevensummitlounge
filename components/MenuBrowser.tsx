"use client";

import Image from "next/image";
import { useDeferredValue, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { LayoutGrid, Search, SearchX, X } from "lucide-react";
import { CategoryIcon, STROKE } from "./Icon";
import { formatPrice, tr } from "@/lib/i18n";
import type { Category, ItemTag, Lang, MenuItem } from "@/lib/types";
import type { T } from "@/lib/site";

const FILTERS: ItemTag[] = ["vegetarian", "vegan", "no_pork", "spicy", "breakfast"];
const SHOWN_TAGS: ItemTag[] = ["vegetarian", "vegan", "no_pork", "spicy", "signature"];

/** Lowercase and strip accents so "ç", "ë" and "e" all match. */
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function MenuBrowser({ categories, items, lang, t }: { categories: Category[]; items: MenuItem[]; lang: Lang; t: T }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<number | "all">("all");
  const [filters, setFilters] = useState<ItemTag[]>([]);
  const dq = useDeferredValue(q);
  const reduce = useReducedMotion();
  const tagLabel = (tag: ItemTag) => t[`tag_${tag}` as keyof T];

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

  if (!items.length) {
    return (
      <div className="wrap empty">
        <LayoutGrid size={32} strokeWidth={STROKE} aria-hidden="true" />
        <p className="lead">{t.menuComing}</p>
      </div>
    );
  }

  const fade = reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } };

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
        <LayoutGroup>
          <AnimatePresence mode="popLayout" initial={false}>
            {groups.length ? (
              groups.map(({ c, list }) => (
                <motion.section key={c.id} className="menucat" layout={!reduce} {...fade} aria-labelledby={`cat-${c.id}`}>
                  <h2 id={`cat-${c.id}`}>
                    <CategoryIcon name={c.icon} size={24} />
                    {tr(c.name, lang)}
                  </h2>
                  <ul className="mitems">
                    <AnimatePresence initial={false}>
                      {list.map((i) => (
                        <motion.li key={i.id} className="mitem" data-out={i.sold_out} layout={!reduce} {...fade}>
                          {i.image ? (
                            <div className="mitem__img">
                              <Image src={i.image.url} alt="" width={i.image.width} height={i.image.height} sizes="(min-width: 900px) 40vw, 100vw" />
                            </div>
                          ) : null}
                          <span className="mitem__name">{tr(i.name, lang)}</span>
                          <span className="mitem__price">{formatPrice(i.price_cents, lang)}</span>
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
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </motion.section>
              ))
            ) : (
              <motion.div key="empty" className="empty" {...fade}>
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
              </motion.div>
            )}
          </AnimatePresence>
        </LayoutGroup>
      </div>
    </>
  );
}
