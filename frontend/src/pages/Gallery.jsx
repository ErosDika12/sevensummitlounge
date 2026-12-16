import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Play } from 'lucide-react';
import { useLang } from '../i18n';
import { apiGet } from '../api';
import { ui } from '../translations';
import MediaPlaceholder from '../components/MediaPlaceholder';
import MediaViewer from '../components/MediaViewer';
import { mediaUrl, galleryPhotoItem } from '../media';

/**
 * Grid thumbnail that only sets its src once the card is within ~one screen of
 * the viewport. Native loading="lazy" in Chromium prefetches 1250–2500px ahead,
 * which on a phone meant ~60 thumbnails before the visitor scrolled at all.
 * The empty card keeps its fixed 2:3 frame, so nothing shifts when it loads.
 */
function GridImage({ src, srcSet, alt, eager }) {
  const ref = useRef(null);
  const [show, setShow] = useState(eager);

  useEffect(() => {
    if (show) return undefined;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShow(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShow(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [show]);

  return (
    <img
      ref={ref}
      src={show ? src : undefined}
      srcSet={show ? srcSet : undefined}
      // Real rendered width of the image inside a card (3 columns everywhere, ~260px from 800px up),
      // so phones ask for ≤ ~360px and get the small derivative.
      sizes="(min-width: 800px) 260px, calc(33vw - 16px)"
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}

/** Turn one /api/media row into the shape the grid and MediaViewer share.
 *  Ids are namespaced because photos and videos come from separate tables. */
function normalize(m, t) {
  if (m.type === 'video') {
    const title = m.title || '';
    return {
      id: `video-${m.id}`,
      type: 'video',
      src: m.src,
      poster: m.poster || m.thumb,
      name: title || t.videos,
      caption: title,
      created_at: m.created_at
    };
  }

  return galleryPhotoItem(m, t.title);
}

export default function Gallery() {
  const { lang } = useLang();
  const t = ui[lang].gallery;
  const modes = [
    { key: 'all', label: t.all },
    { key: 'photos', label: t.photos },
    { key: 'videos', label: t.videos }
  ];

  const [mode, setMode] = useState('all');
  const [media, setMedia] = useState(null);
  const [openIndex, setOpenIndex] = useState(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setMedia(null);
    apiGet('/api/media', lang)
      .then((rows) => {
        if (!cancelled) setMedia(rows);
      })
      .catch(() => {
        if (!cancelled) setMedia([]);
      });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  // Back-to-top appears only after meaningful scrolling, as on the Menu page.
  useEffect(() => {
    let raf = 0;
    function onScroll() {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setShowTop(window.scrollY > 600);
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // One chronological array (already newest first from the API). The filters
  // only drop items; they never re-sort, so every mode keeps the same order.
  const feed = useMemo(() => (media ?? []).map((m) => normalize(m, t)), [media, t]);
  const visible = useMemo(() => {
    if (mode === 'photos') return feed.filter((m) => m.type === 'photo');
    if (mode === 'videos') return feed.filter((m) => m.type === 'video');
    return feed;
  }, [feed, mode]);

  if (media === null) {
    return <div className="page-loading">{t.loading}</div>;
  }

  return (
    <div className="page" id="galeria">
      <header className="page-head">
        <h1>{t.title}</h1>
        <p>{t.subtitle}</p>
      </header>

      <div className="gallery-sticky">
        <div className="menu-type gallery-mode" role="tablist">
          {modes.map(({ key, label }) => (
            <button
              key={key}
              role="tab"
              aria-selected={mode === key}
              className={mode === key ? 'active' : ''}
              onClick={() => {
                setMode(key);
                setOpenIndex(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <>
          <p className="gallery-empty">{mode === 'videos' ? t.noVideos : t.noPhotos}</p>
          {mode !== 'videos' && (
            <div className="gallery-grid gallery-grid--cards">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="gallery-card gallery-card--empty">
                  <MediaPlaceholder lang={lang} text={t.frame} />
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="gallery-grid gallery-grid--cards">
          {visible.map((m, i) => (
            <button
              key={m.id}
              type="button"
              className="gallery-card"
              onClick={() => setOpenIndex(i)}
              aria-label={m.type === 'video' ? m.name : undefined}
            >
              <GridImage
                src={m.type === 'video' ? mediaUrl(m.poster) : m.gridSrc}
                srcSet={m.gridSrcSet}
                alt={m.name}
                eager={i < 4}
              />
              {m.type === 'video' && (
                <span className="gallery-cell-play" aria-hidden="true">
                  <Play size={16} fill="currentColor" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {openIndex !== null && visible.length > 0 && (
        <MediaViewer
          variant="gallery"
          items={visible}
          index={Math.min(openIndex, visible.length - 1)}
          onClose={() => setOpenIndex(null)}
          onChange={setOpenIndex}
        />
      )}

      <button
        type="button"
        className={`menu-top-btn${showTop ? ' is-visible' : ''}`}
        aria-label={ui[lang].menu.backToTop}
        tabIndex={showTop ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ArrowUp size={22} aria-hidden="true" />
      </button>
    </div>
  );
}
