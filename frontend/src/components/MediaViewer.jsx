import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Volume2, VolumeX } from 'lucide-react';
import { useLang } from '../i18n';
import { ui } from '../translations';
import { formatPrice, mediaUrl } from '../media';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { useVerticalNav } from '../hooks/useVerticalNav';
import { useVideoSound, playWithPreference, isSoundBlocked } from '../videoSound';
import MediaPlaceholder from './MediaPlaceholder';

// Wheel/keyboard listeners need the viewer root; tapping a video toggles it.
const toggleHandlers = new WeakMap();

// The photo frame has exactly the photo's own shape: 4:5 for a portrait photo, 4:3 for a
// landscape photo (or the real shape of older media), at the largest size the screen allows.
// The photo fills it completely (object-fit: cover): no bands, no bars, no stretching.
const DEFAULT_RATIO = 4 / 5;
const MENU_RATIO = 4 / 3;

function parseRatio(value) {
  if (typeof value === 'number') return value > 0 ? value : null;
  const m = /^\s*([\d.]+)\s*\/\s*([\d.]+)\s*$/.exec(value || '');
  return m ? Number(m[1]) / Number(m[2]) : null;
}

function fitFrame(availW, availH, ratio) {
  if (!(availW > 0 && availH > 0 && ratio > 0)) return null;
  return availW / availH > ratio
    ? { width: Math.floor(availH * ratio), height: Math.floor(availH) }
    : { width: Math.floor(availW), height: Math.floor(availW / ratio) };
}

/** Measures the slide (minus its padding, the card padding and the text below the photo). */
function useFittedFrame(slideRef, bodyRef, ratio, chrome) {
  const [frame, setFrame] = useState(null);

  useLayoutEffect(() => {
    const slide = slideRef.current;
    if (!slide) return undefined;
    const measure = () => {
      const cs = getComputedStyle(slide);
      const maxW = parseFloat(cs.getPropertyValue('--mv-max-w')) || Infinity;
      const innerW = slide.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const innerH = slide.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const bodyH = bodyRef.current ? bodyRef.current.offsetHeight : 0;
      const next = fitFrame(Math.min(innerW, maxW) - chrome, innerH - bodyH - chrome, ratio);
      setFrame((prev) => (prev && next && prev.width === next.width && prev.height === next.height ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(slide);
    if (bodyRef.current) ro.observe(bodyRef.current);
    return () => ro.disconnect();
  }, [slideRef, bodyRef, ratio, chrome]);

  return frame;
}

function Caption({ text, t }) {
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !expanded) setOverflowing(el.scrollHeight > el.clientHeight + 1);
  }, [text, expanded]);

  if (!text) return null;
  return (
    <div className={`mv-caption${expanded ? ' is-expanded' : ''}`}>
      <p ref={ref} className="mv-caption-text">
        {text}
      </p>
      {(overflowing || expanded) && (
        <button type="button" data-no-swipe className="mv-caption-more" onClick={() => setExpanded((v) => !v)}>
          {expanded ? t.seeLess : t.seeMore}
        </button>
      )}
    </div>
  );
}

function Slide({ item, offset, active, variant, muted, onMutedChange, categoryName, note, total, position, onBackdrop, t }) {
  const { lang } = useLang();
  const slideRef = useRef(null);
  const bodyRef = useRef(null);
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(false);
  // Known shape first (4:5 / 4:3 from the photo record), otherwise the real size once loaded.
  const [naturalRatio, setNaturalRatio] = useState(null);
  // Older photos without a stored shape (e.g. 2:3 or 3:2 originals) still open in one of the two
  // approved frames: 4:5 if taller than wide, 4:3 otherwise (centred cover crop, file unchanged).
  // Videos keep their real shape.
  const snapped = naturalRatio && item.type !== 'video' ? (naturalRatio < 1 ? 4 / 5 : 4 / 3) : naturalRatio;
  // Menu viewer: every item (photo or "no photo" placeholder) opens in the same 4:3 landscape frame,
  // the photo covers it centred (file unchanged).
  const baseRatio = variant === 'menu' ? MENU_RATIO : parseRatio(item.ratio) || snapped || DEFAULT_RATIO;
  // Gallery viewer, portrait PHOTO: a tall, video-like 9:16 frame (as tall as the phone allows),
  // the photo fills it with a centred cover crop (never stretched; the file is unchanged).
  // Landscape photos keep 4:3, videos their real shape, the Menu viewer is unchanged.
  const tallPortrait = variant === 'gallery' && !item.src && baseRatio < 1;
  const ratio = tallPortrait ? 9 / 16 : baseRatio;
  const chrome = variant === 'menu' ? 12 : 0; // the menu card's white border (6px each side)
  // Gallery: caption and counter sit INSIDE the photo, so the frame gets the whole height.
  const noBodyRef = useRef(null);
  const frame = useFittedFrame(slideRef, variant === 'menu' ? bodyRef : noBodyRef, ratio, chrome);

  // Only the active slide plays (so two videos never sound at once). A video that BECOMES active
  // uses the shared sound preference: ON stays ON from one video to the next. If the browser
  // blocks unmuted playback it plays muted and the sound button shows that it needs a tap.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    if (!active) {
      video.pause();
      try {
        video.currentTime = 0;
      } catch {
        /* metadata not loaded yet */
      }
      return undefined;
    }
    setPaused(false);
    let cancelled = false;
    playWithPreference(video).then((ok) => {
      if (!cancelled) onMutedChange(!ok);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, item.id]);

  // The shared preference changed (this viewer's button): apply it to the active video only.
  useEffect(() => {
    const video = videoRef.current;
    if (video && active) video.muted = muted;
  }, [muted, active]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    toggleHandlers.set(video, () => {
      if (video.paused) {
        video.play()?.catch?.(() => {});
        setPaused(false);
      } else {
        video.pause();
        setPaused(true);
      }
    });
    return () => toggleHandlers.delete(video);
  }, []);

  const media = item.src ? (
    <video
      ref={videoRef}
      className="mv-media"
      src={mediaUrl(item.src)}
      poster={item.poster ? mediaUrl(item.poster) : undefined}
      playsInline
      loop
      muted={!active || muted}
      preload={active ? 'auto' : 'metadata'}
      disablePictureInPicture
      aria-label={item.name}
      onLoadedMetadata={(e) => e.currentTarget.videoHeight && setNaturalRatio(e.currentTarget.videoWidth / e.currentTarget.videoHeight)}
    />
  ) : item.image ? (
    <img
      className="mv-media"
      src={mediaUrl(item.image)}
      srcSet={item.srcSet}
      sizes={item.srcSet ? '(min-width: 800px) 75vw, 95vw' : undefined}
      alt={item.name}
      draggable={false}
      decoding="async"
      loading={Math.abs(offset) <= 1 ? 'eager' : 'lazy'}
      onLoad={(e) => e.currentTarget.naturalHeight && setNaturalRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
    />
  ) : (
    <div className="mv-media mv-placeholder">
      <MediaPlaceholder size="viewer" lang={lang} />
    </div>
  );

  const style = { transform: `translate3d(0, calc(${offset * 100}% + var(--mv-drag, 0px)), 0)` };
  const cardStyle = frame ? { width: frame.width + chrome } : undefined;
  const mediaStyle = frame ? { width: frame.width, height: frame.height } : undefined;

  return (
    <div
      ref={slideRef}
      className="mv-slide"
      data-active={active ? 'true' : undefined}
      style={style}
      onClick={variant === 'menu' ? (e) => e.target === e.currentTarget && onBackdrop() : undefined}
    >
      <article className={`mv-card${variant === 'gallery' ? ' mv-card--dark' : ''}`} style={cardStyle}>
        <div className="mv-card-media" style={mediaStyle}>
          {media}
          {item.src && paused && active && <span className="mv-paused" aria-hidden="true" />}
          {variant !== 'menu' && total > 1 && (
            <span className="mv-overlay-counter">
              {position} / {total}
            </span>
          )}
          {variant !== 'menu' && item.caption ? (
            <div className="mv-overlay-caption">
              <Caption key={item.id} text={item.caption} t={t} />
            </div>
          ) : null}
        </div>
        {variant === 'menu' ? (
          <div ref={bodyRef} className="mv-card-body">
            {categoryName && <span className="mv-card-category">{categoryName}</span>}
            <h2>{item.name}</h2>
            {item.description && <p>{item.description}</p>}
            {formatPrice(item.price, lang) && <p className="mv-card-price">{formatPrice(item.price, lang)}</p>}
            {note && <p className="mv-card-note">{note}</p>}
            {total > 1 && (
              <span className="mv-card-counter">
                {position} / {total}
              </span>
            )}
          </div>
        ) : null}
      </article>
    </div>
  );
}

/**
 * One viewer for Menu and Gallery (phone, tablet and desktop alike).
 * variant="menu"    -> white card, text below the photo.
 * variant="gallery" -> dark card, caption and counter below the photo.
 * The photo always fills its frame automatically. Navigation is vertical (see useVerticalNav).
 */
export default function MediaViewer({ items, index, variant = 'gallery', categoryName, note, onClose, onChange }) {
  const { lang } = useLang();
  const t = { ...ui[lang].preview, seeMore: ui[lang].gallery.seeMore, seeLess: ui[lang].gallery.seeLess };
  const rootRef = useRef(null);
  // Shared video sound preference (same for every video on the site) and whether the browser
  // blocked sound for the current video (then it plays muted until the visitor taps the button).
  const [soundOn, setSoundOn] = useVideoSound();
  const [blocked, setBlocked] = useState(false);
  const muted = !soundOn || blocked;
  const count = items.length;
  const current = items[index];
  const hasVideo = Boolean(current?.src);

  useBodyScrollLock(true);

  const goNext = useCallback(() => {
    if (index < count - 1) onChange(index + 1);
  }, [index, count, onChange]);
  const goPrev = useCallback(() => {
    if (index > 0) onChange(index - 1);
  }, [index, onChange]);

  const onTap = useCallback((target) => {
    const video = target?.closest?.('video');
    if (video) toggleHandlers.get(video)?.();
  }, []);

  const { drag, dragging } = useVerticalNav(rootRef, {
    index,
    count,
    onNext: goNext,
    onPrev: goPrev,
    onTap,
    onKeyEscape: onClose
  });

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  if (!current) return null;

  const visible = [];
  for (let i = Math.max(0, index - 1); i <= Math.min(count - 1, index + 1); i += 1) visible.push(i);

  const node = (
    <div
      ref={rootRef}
      className={`mv mv-${variant}${dragging ? ' is-dragging' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={current.name}
      tabIndex={-1}
      style={{ '--mv-drag': `${drag}px` }}
    >
      <div className="mv-track">
        {visible.map((i) => (
          <Slide
            key={items[i].id}
            item={items[i]}
            offset={i - index}
            active={i === index}
            variant={variant}
            muted={muted}
            onMutedChange={setBlocked}
            categoryName={categoryName}
            note={note}
            total={count}
            position={i + 1}
            onBackdrop={onClose}
            t={t}
          />
        ))}
      </div>

      <button type="button" data-no-swipe className="mv-btn mv-close" aria-label={t.close} onClick={onClose}>
        <X size={24} strokeWidth={2.5} />
      </button>

      {hasVideo && (
        <button
          type="button"
          data-no-swipe
          className="mv-btn mv-sound"
          aria-label={muted ? t.unmute : t.mute}
          aria-pressed={!muted}
          onClick={() => {
            // Inside the tap the browser allows sound: turn it ON (or resume after a block) / OFF.
            const video = rootRef.current?.querySelector('.mv-slide[data-active] video');
            if (muted) {
              setSoundOn(true);
              setBlocked(false);
              if (video) {
                video.muted = false;
                video.play()?.catch?.((err) => isSoundBlocked(err) && setBlocked(true));
              }
            } else {
              setSoundOn(false);
              if (video) video.muted = true;
            }
          }}
        >
          {muted ? <VolumeX size={22} aria-hidden="true" /> : <Volume2 size={22} aria-hidden="true" />}
        </button>
      )}

      {/* No arrow buttons (Menu and Gallery): swipe, mouse wheel and the keyboard move between items. */}
    </div>
  );

  return createPortal(node, document.body);
}
