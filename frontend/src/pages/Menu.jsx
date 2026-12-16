import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Beer,
  BookOpen,
  Coffee,
  CupSoda,
  GlassWater,
  Grape,
  Martini,
  Percent,
  Salad,
  Soup,
  UtensilsCrossed,
  Wine
} from 'lucide-react';
import { useLang } from '../i18n';
import { apiGet } from '../api';
import { ui } from '../translations';
import MediaViewer from '../components/MediaViewer';
import MediaPlaceholder from '../components/MediaPlaceholder';
import { formatPrice, mediaUrl, menuPhoto, menuViewerItem } from '../media';
// Category order is shared with the homepage Menu rotator (one ordering, see menuOrder.js).
import { FOOD_ORDER, DRINK_ORDER, matchOrderEntry, sortedMenu, isDailyOffersCategory, categoryLabel as labelFor } from '../menuOrder';

const CATEGORY_ICONS = {
  breakfast: Coffee,
  lunch: Salad,
  dinner: Soup,
  'daily-offers': Percent,
  'daily-menu': BookOpen,
  salads: Salad,
  mains: Soup,
  sides: Coffee,
  'draft-beers': Beer,
  beers: Beer,
  wines: Wine,
  cocktails: Martini,
  shots: GlassWater,
  raki: CupSoda,
  whiskey: GlassWater,
  vodka: GlassWater,
  gin: GlassWater,
  rum: GlassWater,
  tequila: GlassWater,
  liqueurs: Grape,
  cognac: Wine,
  champagne: CupSoda
};

function iconForCategory(name, type) {
  const order = type === 'food' ? FOOD_ORDER : DRINK_ORDER;
  const idx = matchOrderEntry(name, order);
  if (idx >= 0) return CATEGORY_ICONS[order[idx].id];
  return type === 'food' ? UtensilsCrossed : Wine;
}

function CategoryCard({ label, Icon, onClick }) {
  return (
    <button type="button" className="menu-cat-card" onClick={onClick}>
      <span className="menu-cat-card-icon" aria-hidden="true">
        <Icon size={28} strokeWidth={1.75} />
      </span>
      <span className="menu-cat-card-label">{label}</span>
    </button>
  );
}

function ProductCard({ item, onOpen }) {
  const { lang } = useLang();
  const price = formatPrice(item.price, lang);
  return (
    <button
      type="button"
      className={`menu-product-card${item.orientation === 'landscape' ? ' is-landscape' : ''}`}
      onClick={() => onOpen(item)}
      aria-label={item.name}
    >
      <span className="menu-product-media">
        {item.image ? (
          <img src={mediaUrl(menuPhoto(item, 'medium'))} alt="" loading="lazy" decoding="async" />
        ) : (
          <MediaPlaceholder size="card" lang={lang} />
        )}
      </span>
      <span className="menu-product-body">
        <span className="menu-product-name">{item.name}</span>
        {/* Always rendered (empty without a description) so every card keeps the same height. */}
        <span className="menu-product-desc" aria-hidden={item.description ? undefined : 'true'}>
          {item.description || ''}
        </span>
        {price && <span className="menu-product-price">{price}</span>}
      </span>
    </button>
  );
}

export default function Menu() {
  const { lang } = useLang();
  const t = ui[lang].menu;
  const [categories, setCategories] = useState(null);
  const [view, setView] = useState('root');
  const [type, setType] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [preview, setPreview] = useState({ items: [], index: 0, categoryName: '' });

  useEffect(() => {
    apiGet('/api/menu', lang)
      .then(setCategories)
      .catch(() => setCategories([]));
  }, [lang]);

  useEffect(() => {
    window.history.replaceState({ ...(window.history.state || {}), menuLevel: 'root' }, '');

    function onPopState(e) {
      const state = e.state || { menuLevel: 'root' };
      const level = state.menuLevel || 'root';
      if (level === 'items') {
        setView('items');
        setType(state.type ?? null);
        setActiveId(state.activeId ?? null);
        return;
      }
      if (level === 'categories') {
        setView('categories');
        setType(state.type ?? null);
        setActiveId(null);
        return;
      }
      setView('root');
      setType(null);
      setActiveId(null);
    }

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // /menu?pije (the homepage draft-beer button): open the Drinks categories directly, once.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('pije')) return;
    window.history.replaceState({ ...(window.history.state || {}), menuLevel: 'root' }, '', '/menu');
    window.history.pushState({ menuLevel: 'categories', type: 'drinks' }, '');
    setType('drinks');
    setActiveId(null);
    setView('categories');
  }, []);

  // Re-tapping the active "Menu" tab (dispatched from Layout) returns to the root.
  useEffect(() => {
    function onReset() {
      setPreview({ items: [], index: 0, categoryName: '' });
      setView('root');
      setType(null);
      setActiveId(null);
      // Unwind the category/item history entries we pushed so Back never
      // lands on a phantom level.
      const level = window.history.state?.menuLevel;
      const depth = level === 'items' ? 2 : level === 'categories' ? 1 : 0;
      if (depth > 0) window.history.go(-depth);
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
    window.addEventListener('menu:reset', onReset);
    return () => window.removeEventListener('menu:reset', onReset);
  }, []);

  // Floating back-to-top button.
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    let raf = 0;
    function onScroll() {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setShowTop(window.scrollY > 480);
      });
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const closePreview = useCallback(() => setPreview({ items: [], index: 0, categoryName: '' }), []);
  const changePreview = useCallback((index) => setPreview((p) => ({ ...p, index })), []);

  const { food: foodCategories, drinks: drinkCategories } = useMemo(() => sortedMenu(categories), [categories]);

  const visibleCategories = type === 'food' ? foodCategories : type === 'drinks' ? drinkCategories : [];
  const active = visibleCategories.find((c) => c.id === activeId) ?? null;

  function categoryLabel(c) {
    return labelFor(c, t.dailyOffers);
  }

  function openType(next) {
    const state = { menuLevel: 'categories', type: next };
    window.history.pushState(state, '');
    setType(next);
    setActiveId(null);
    setView('categories');
  }

  function openCategory(cat) {
    const state = { menuLevel: 'items', type, activeId: cat.id };
    window.history.pushState(state, '');
    setActiveId(cat.id);
    setView('items');
  }

  function goBack() {
    window.history.back();
  }

  function openPreview(item, list, categoryName) {
    const index = list.findIndex((i) => i.id === item.id);
    setPreview({
      items: list.map(menuViewerItem),
      index: index >= 0 ? index : 0,
      categoryName
    });
  }

  if (!categories) {
    return <div className="page-loading">{t.loading}</div>;
  }

  return (
    <div className="page menu-browse">
      <header className="page-head">
        <h1>{t.heading}</h1>
      </header>

      {view !== 'root' && (
        <button type="button" className="menu-back-btn" onClick={goBack}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t.back}
        </button>
      )}

      {view === 'root' && (
        <section className="menu-root" aria-label={t.heading}>
          <button type="button" className="menu-root-card" onClick={() => openType('food')}>
            <span className="menu-root-icon" aria-hidden="true">
              <UtensilsCrossed size={40} strokeWidth={1.6} />
            </span>
            <span className="menu-root-label">{t.food}</span>
          </button>
          <button type="button" className="menu-root-card" onClick={() => openType('drinks')}>
            <span className="menu-root-icon" aria-hidden="true">
              <Wine size={40} strokeWidth={1.6} />
            </span>
            <span className="menu-root-label">{t.drinks}</span>
          </button>
        </section>
      )}

      {view === 'categories' && (
        <section className="menu-cat-grid" aria-label={type === 'food' ? t.food : t.drinks}>
          {visibleCategories.map((c) => {
            const Icon = iconForCategory(c.name, type);
            return (
              <CategoryCard
                key={c.id}
                label={categoryLabel(c)}
                Icon={Icon}
                onClick={() => openCategory(c)}
              />
            );
          })}
        </section>
      )}

      {view === 'items' && active && (
        <section id="menu" className="menu-products-section" aria-label={categoryLabel(active)}>
          <h2 className="menu-products-title">{categoryLabel(active)}</h2>
          {isDailyOffersCategory(active.name) && <p className="menu-note">{t.dailyNote}</p>}
          {active.note && !isDailyOffersCategory(active.name) && <p className="menu-note">{active.note}</p>}

          {active.items.length === 0 ? (
            <p className="menu-note">{t.emptyCategory}</p>
          ) : (
            <div className="menu-product-grid">
              {active.items.map((item) => (
                <ProductCard
                  key={item.id}
                  item={item}
                  onOpen={() => openPreview(item, active.items, categoryLabel(active))}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {preview.items.length > 0 && (
        <MediaViewer
          variant="menu"
          items={preview.items}
          index={preview.index}
          categoryName={preview.categoryName}
          onClose={closePreview}
          onChange={changePreview}
        />
      )}

      <button
        type="button"
        className={`menu-top-btn${showTop ? ' is-visible' : ''}`}
        aria-label={t.backToTop}
        tabIndex={showTop ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ArrowUp size={22} aria-hidden="true" />
      </button>
    </div>
  );
}
