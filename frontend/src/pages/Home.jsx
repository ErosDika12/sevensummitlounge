import { Link } from 'react-router-dom';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChefHat, Mountain, Users, Phone, MapPin, Clock, Navigation, Star, Volume2, VolumeX, Beer, Wine } from 'lucide-react';
import { useLang } from '../i18n';
import { useSettings } from '../settings';
import { apiGet } from '../api';
import { ui } from '../translations';
import MediaViewer from '../components/MediaViewer';
import MediaPlaceholder from '../components/MediaPlaceholder';
import { formatPrice, mediaUrl, menuPhoto, menuViewerItem, galleryPhotoItem } from '../media';
import DirectionsLink from '../components/DirectionsLink';
import { useVideoSound, playWithPreference, isSoundBlocked } from '../videoSound';
import {
  MENU_SLOTS,
  GALLERY_SLOTS,
  homeMenuItems,
  homeScheduleAt,
  msToNextMinute,
  ringSlice,
  nextRingStart,
  menuViewerList,
  galleryViewerList,
  createGalleryRotation,
  preloadImages
} from '../homeRotation';
import { useRotationClock, useOutgoing, useHold } from '../hooks/useRotationClock';

const highlightIcons = [ChefHat, Mountain, Users, Phone];

// After a change the old card stays on top until its animation ends (see .home-rot-* in styles.css):
// Menu 450 ms per card + 5 × 45 ms stagger; Gallery 600 ms crossfade + 8 × 50 ms stagger.
const MENU_SWAP_MS = 750;
const GALLERY_SWAP_MS = 1100;

/** One homepage Menu card's content (photo, category, name, description). */
function MenuFace({ item, out = false, animate = false }) {
  const { lang } = useLang();
  return (
    <div className={`home-rot-face${out ? ' is-out' : animate ? ' is-in' : ''}`} aria-hidden={out || undefined}>
      <span className="menu-item-thumb">
        {item.image ? (
          <img src={mediaUrl(menuPhoto(item, 'small'))} alt="" loading="lazy" decoding="async" />
        ) : (
          <MediaPlaceholder size="thumb" lang={lang} />
        )}
      </span>
      <div className="menu-item-body">
        <span className="home-rot-cat">{item.categoryName}</span>
        <h3>{item.name}</h3>
        {item.description && <p>{item.description}</p>}
        {formatPrice(item.price, lang) && <span className="menu-item-price">{formatPrice(item.price, lang)}</span>}
      </div>
    </div>
  );
}

const LAST_HERO_KEY = 'seven_summits_hero_last';
function readLastHero() {
  try {
    return localStorage.getItem(LAST_HERO_KEY) || '';
  } catch {
    return '';
  }
}
function writeLastHero(src) {
  try {
    if (src) localStorage.setItem(LAST_HERO_KEY, src);
  } catch {
    /* private mode: the start is still random */
  }
}
/** Random order of `list`; with 2+ videos the first one is never `avoid`. */
/** A homepage rotation entry is a photo (shown HERO_PHOTO_MS) unless it is a video file. */
export const HERO_PHOTO_MS = 2000;
export const isHeroPhoto = (src) => !/\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(src || ''));

export function heroShuffle(list, avoid, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (a.length > 1 && a[0] === avoid) {
    const k = 1 + Math.floor(random() * (a.length - 1));
    [a[0], a[k]] = [a[k], a[0]];
  }
  return a;
}

export default function Home() {
  const settings = useSettings();
  const { lang } = useLang();
  const t = ui[lang].home;
  const tg = ui[lang].gallery;
  const tm = ui[lang].menu;
  const tc = ui[lang].contact;
  const b = ui[lang].buttons;

  const [menuCategories, setMenuCategories] = useState(null);
  const [photos, setPhotos] = useState(null);
  const [preview, setPreview] = useState({ items: [], index: 0, categoryName: '', type: 'menu' });
  // Which rotation entry has a picture on screen. Until the new entry is ready, the last frame of
  // the previous one stays visible (heroBackdrop), so a switch never shows a black frame.
  const [heroReadySrc, setHeroReadySrc] = useState('');
  const [heroBackdrop, setHeroBackdrop] = useState('');
  const heroVideoRef = useRef(null);
  // Homepage videos chosen in Admin → Ballina play in that order and start again; with one uploaded
  // video, that one loops; with nothing chosen, every ready Gallery video plays, shuffled. No video
  // at all: a labelled empty frame.
  const heroPlaylist = settings.hero_videos?.length
    ? settings.hero_videos.map(mediaUrl)
    : settings.hero_video
      ? [mediaUrl(settings.hero_video)]
      : [];
  const heroSequence = (avoid) => (settings.hero_videos_ordered ? heroPlaylist : heroShuffle(heroPlaylist, avoid));
  const heroPlaylistKey = heroPlaylist.join(',');
  // Shuffled play order: a new visit starts with a random video (not the one the previous visit
  // started with), every video plays once before the order is reshuffled, and the reshuffle never
  // repeats the video that just ended.
  const [heroOrder, setHeroOrder] = useState(() => heroSequence(readLastHero()));
  const [heroIndex, setHeroIndex] = useState(0);
  const heroSrc = heroOrder[heroIndex] ?? heroPlaylist[0];
  const heroRotates = heroPlaylist.length > 1;
  const heroIsPhoto = Boolean(heroSrc) && isHeroPhoto(heroSrc);
  const heroVisible = heroReadySrc === heroSrc;
  const heroNextSrc = heroRotates ? heroOrder[(heroIndex + 1) % heroOrder.length] : '';
  // Fetch the next entry early, so it is usually ready the moment it is needed.
  useEffect(() => {
    if (!heroNextSrc) return undefined;
    if (isHeroPhoto(heroNextSrc)) {
      const img = new Image();
      img.src = heroNextSrc;
      return undefined;
    }
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous';
    v.muted = true;
    v.preload = 'auto';
    v.src = heroNextSrc;
    v.load();
    return () => {
      v.removeAttribute('src');
      v.load();
    };
  }, [heroNextSrc]);
  // Ready check that does not depend on catching the load event (a preloaded photo/video can be
  // ready before React listens): until the new entry is visible, look every 150 ms whether it has a
  // picture to show.
  useEffect(() => {
    if (heroVisible || !heroSrc) return undefined;
    const check = () => {
      const el = heroFrameRef.current?.querySelector(".hero-video:not(.hero-backdrop)");
      if (!el) return;
      const ready = el.tagName === "IMG" ? el.complete && el.naturalWidth > 0 : el.readyState >= 2;
      if (ready) setHeroReadySrc(heroSrc);
    };
    check();
    const t = setInterval(check, 150);
    return () => clearInterval(t);
  }, [heroSrc, heroVisible]);
  // Once the new entry is visible, drop the still behind it (after the fade-in).
  useEffect(() => {
    if (!heroVisible || !heroBackdrop) return undefined;
    const t = setTimeout(() => setHeroBackdrop(''), 700);
    return () => clearTimeout(t);
  }, [heroVisible, heroBackdrop]);
  const heroFrameRef = useRef(null);
  const heroKeyRef = useRef(heroPlaylistKey);
  useEffect(() => {
    // First run: keep the order chosen at mount (no second shuffle, no reload of the video).
    if (heroKeyRef.current === heroPlaylistKey && heroIndex === 0 && heroOrder.length === heroPlaylist.length) {
      writeLastHero(heroOrder[0]);
      heroKeyRef.current = null;
      return;
    }
    heroKeyRef.current = null;
    const order = heroSequence(readLastHero());
    setHeroOrder(order);
    setHeroIndex(0);
    writeLastHero(order[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroPlaylistKey]);
  /** A still of what is on screen now (current video frame, or the current photo). */
  function snapshotHero() {
    if (heroIsPhoto) return heroSrc;
    const v = heroVideoRef.current;
    if (!v || v.readyState < 2 || !v.videoWidth) return heroBackdrop;
    try {
      const c = document.createElement('canvas');
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0);
      return c.toDataURL('image/jpeg', 0.82);
    } catch {
      return heroBackdrop;
    }
  }
  function nextHeroVideo() {
    if (!heroRotates) return;
    setHeroBackdrop(snapshotHero());
    if (heroIndex + 1 < heroOrder.length) setHeroIndex(heroIndex + 1);
    else {
      setHeroOrder(heroSequence(heroOrder[heroOrder.length - 1]));
      setHeroIndex(0);
    }
  }
  // The homepage video only plays (and only makes sound) while it is on screen: scrolled away, it
  // pauses; back in view, it continues with the shared sound preference. It starts as "not in view"
  // until the observer has answered, so a video that finishes loading after the visitor scrolled
  // away never starts on its own.
  const [heroInView, setHeroInView] = useState(false);
  useEffect(() => {
    const frame = heroFrameRef.current;
    if (!frame) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setHeroInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => setHeroInView(e.intersectionRatio >= 0.25), { threshold: [0, 0.25, 0.5] });
    io.observe(frame);
    return () => io.disconnect();
  }, []);
  // A photo in the rotation stays 2 seconds, then the next entry follows (paused while a viewer is
  // open or the homepage top is off screen, like the videos).
  useEffect(() => {
    if (!heroIsPhoto || !heroRotates || !heroInView) return undefined;
    const t = setTimeout(nextHeroVideo, HERO_PHOTO_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroSrc, heroIndex, heroIsPhoto, heroRotates, heroInView]);

  useEffect(() => {
    apiGet('/api/menu', lang)
      .then(setMenuCategories)
      .catch(() => setMenuCategories([]));
    apiGet('/api/gallery', lang)
      .then(setPhotos)
      .catch(() => setPhotos([]));
  }, [lang]);

  const menuSectionRef = useRef(null);
  const gallerySectionRef = useRef(null);
  const viewerOpen = preview.items.length > 0;

  // Homepage video sound = the shared video sound preference (the same one the Gallery and Menu
  // viewers use). This effect is the ONLY place that starts the homepage video (no autoPlay): it
  // plays while the video is on screen and no viewer is open, and pauses otherwise, so two videos
  // never play sound at the same time and an off-screen video is never heard.
  const [soundOn, setSoundOn] = useVideoSound();
  const [heroBlocked, setHeroBlocked] = useState(false);
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return undefined;
    if (viewerOpen || !heroInView) {
      video.pause();
      return undefined;
    }
    let cancelled = false;
    playWithPreference(video).then((ok) => {
      if (!cancelled) setHeroBlocked(!ok);
    });
    return () => {
      cancelled = true;
    };
    // heroSrc: the next video in the rotation starts with the same sound preference.
  }, [viewerOpen, soundOn, heroSrc, heroInView]);

  // ---- Menu preview: ONLY the food category chosen in Admin → Ballina (default Ofertat Ditore),
  // at most six cards. More than six items: every 7 s the next six of that same category, looping
  // inside it. Six or fewer: shown as they are, no rotation.
  // The category follows the restaurant's clock (Breakfast 07-11, Daily Offers 11-13, Main Dishes 13-07,
  // Kosovo time; see homeScheduleAt). Re-checked every minute
  // and when the tab comes back: no network requests.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, msToNextMinute());
    };
    timer = setTimeout(tick, msToNextMinute());
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  const chosenCategoryId = homeScheduleAt(now, settings).categoryId;
  // The drinks button. With a draft-beer category in the Menu it names that one, with up to four
  // of its beers as small photos below; otherwise it opens the drinks.
  const draftCategory = useMemo(
    () => (menuCategories || []).find((c) => c.type === 'drinks' && /draft/i.test(c.name || '')),
    [menuCategories]
  );
  const draftBeers = useMemo(() => (draftCategory?.items || []).slice(0, 4), [draftCategory]);
  const menuItems = useMemo(
    () => homeMenuItems(menuCategories, chosenCategoryId, tm.dailyOffers),
    [menuCategories, chosenCategoryId, tm.dailyOffers]
  );
  const [menuPos, setMenuPos] = useState({ list: null, start: 0 });
  // A new category, new data or another language starts again from the first item (no stale position).
  const menuStart = menuPos.list === menuItems ? menuPos.start : 0;
  const menuVisible = useMemo(() => ringSlice(menuItems, menuStart, MENU_SLOTS), [menuItems, menuStart]);
  const [menuHeld, menuHoldHandlers] = useHold();
  const menuRunning = useRotationClock(menuSectionRef, {
    enabled: menuItems.length > MENU_SLOTS,
    held: viewerOpen || menuHeld,
    resetKey: menuItems,
    onTick: () =>
      setMenuPos((p) => {
        const current = p.list === menuItems ? p.start : 0;
        return { list: menuItems, start: nextRingStart(menuItems.length, current, MENU_SLOTS) };
      })
  });
  // While it runs, the next six thumbnails are loaded ahead of time.
  useEffect(() => {
    if (!menuRunning) return;
    const next = ringSlice(menuItems, nextRingStart(menuItems.length, menuStart, MENU_SLOTS), MENU_SLOTS);
    preloadImages(next.filter((item) => item.image).map((item) => mediaUrl(menuPhoto(item, 'small'))));
  }, [menuRunning, menuItems, menuStart]);
  const menuSlots = useOutgoing(menuVisible, MENU_SWAP_MS);

  // ---- Gallery rotator: nine random photos from a shuffled queue of every published photo,
  // every 7 s, no duplicates, every photo once before the queue is reshuffled. Photos only.
  const [gallery, setGallery] = useState({ rotation: null, visible: [] });
  useLayoutEffect(() => {
    if (!photos) return;
    const rotation = createGalleryRotation(photos, GALLERY_SLOTS);
    setGallery({ rotation, visible: rotation.visible });
  }, [photos]);
  const [galleryHeld, galleryHoldHandlers] = useHold();
  const galleryRunning = useRotationClock(gallerySectionRef, {
    enabled: Boolean(gallery.rotation?.rotates),
    held: viewerOpen || galleryHeld,
    resetKey: gallery.rotation,
    onTick: () => {
      const { rotation } = gallery;
      if (rotation?.rotates) setGallery({ rotation, visible: rotation.advance() });
    }
  });
  useEffect(() => {
    if (galleryRunning && gallery.rotation?.rotates) preloadImages(gallery.rotation.upcoming.map((p) => mediaUrl(p.thumb)));
  }, [galleryRunning, gallery]);
  const gallerySlots = useOutgoing(gallery.visible, GALLERY_SWAP_MS);

  const phone = settings.phone?.replace(/\s/g, '');
  const galleryCta = lang === 'en' ? 'See Gallery' : 'Shiko Galerinë';

  function closePreview() {
    setPreview({ items: [], index: 0, categoryName: '', type: 'menu' });
  }

  // Sound ON/OFF for the homepage video. The tap itself allows sound in the browser.
  const heroSound = soundOn && !heroBlocked;
  function toggleHeroMute() {
    const video = heroVideoRef.current;
    if (heroSound) {
      setSoundOn(false);
      if (video) video.muted = true;
      return;
    }
    setSoundOn(true);
    setHeroBlocked(false);
    if (video) {
      video.muted = false;
      video.play()?.catch?.((err) => isSoundBlocked(err) && setHeroBlocked(true));
    }
  }

  // A homepage Menu card opens the same viewer as the Menu page: the item's own category, at that item.
  function openMenuItem(item) {
    const { items, index, categoryName } = menuViewerList(menuItems, item);
    setPreview({ items: items.map(menuViewerItem), index, categoryName, type: 'menu' });
  }

  // A homepage photo opens the Gallery viewer on the nine photos on screen, at that photo.
  function openGalleryPhoto(photo) {
    const { items, index } = galleryViewerList(gallery.visible, photo);
    setPreview({ items: items.map((p) => galleryPhotoItem(p, tg.title)), index, categoryName: tg.title, type: 'gallery' });
  }

  // Homepage texts, highlight cards and the Historia picture are edited in Admin → Ballina.
  // Empty settings fall back to the texts the site has always shown.
  const menuText = settings.home_menu_text || t.menuIntro;
  const galleryText = settings.home_gallery_text || tg.subtitle;
  const storyText = settings.home_story_text || t.visitText;
  const highlights = (Array.isArray(settings.home_highlights) && settings.home_highlights.length
    ? settings.home_highlights
    : t.highlights
  ).slice(0, highlightIcons.length);
  const storyImage = settings.home_story_image;

  return (
    <div className="home-scroll">
      {/* 1. Ballina: matches bottom nav */}
      <section id="ballina" className="home-section hero">
        <div className="hero-video-frame" ref={heroFrameRef}>
          {heroBackdrop && <img className="hero-video hero-backdrop is-visible" src={heroBackdrop} alt="" aria-hidden="true" />}
          {!heroSrc ? (
            <MediaPlaceholder type="video" size="viewer" lang={lang} text={t.videoFrame} />
          ) : heroIsPhoto ? (
            <img
              key={heroSrc}
              className={`hero-video hero-photo${heroVisible ? ' is-visible' : ''}`}
              src={heroSrc}
              alt=""
              decoding="async"
              ref={(el) => {
                // A preloaded photo can finish before React listens for `load`: mark it ready here.
                if (el && el.complete && el.naturalWidth > 0) setHeroReadySrc(heroSrc);
              }}
              onLoad={() => setHeroReadySrc(heroSrc)}
              onError={nextHeroVideo}
            />
          ) : (
          <video
            ref={heroVideoRef}
            className={`hero-video${heroVisible ? ' is-visible' : ''}`}
            src={heroSrc}
            crossOrigin="anonymous" // so a still can be taken from a video in the Blob store
            muted
            playsInline
            webkit-playsinline="true"
            loop={!heroRotates}
            onEnded={nextHeroVideo}
            onError={nextHeroVideo}
            preload="auto"
            onLoadedData={() => setHeroReadySrc(heroSrc)}
            onPlaying={() => setHeroReadySrc(heroSrc)}
          />
          )}
        </div>
        {heroSrc && !heroIsPhoto && (
        <button
          type="button"
          className="hero-mute-btn"
          onClick={toggleHeroMute}
          aria-label={heroSound ? (lang === 'en' ? 'Sound off' : 'Fik zërin') : lang === 'en' ? 'Sound on' : 'Ndiz zërin'}
          aria-pressed={heroSound}
        >
          {heroSound ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
        </button>
        )}
        <div className="hero-content">
          <h1>{settings.site_name}</h1>
          <p className="hero-tagline">{settings.tagline}</p>
          <p className="hero-text">{settings.home_intro}</p>
        </div>
      </section>

      {/* 2. Galeria: above Menyja (owner meeting): button → text → photos (3-col) */}
      <section id="galeria" ref={gallerySectionRef} className="home-section section home-gallery">
        <Link to="/gallery" className="btn btn-primary home-section-link">
          {galleryCta}
        </Link>
        <p className="home-section-desc">{galleryText}</p>
        {photos === null ? (
          <p className="home-loading">{tg.loading}</p>
        ) : photos.length === 0 ? (
          <div className="home-gallery-grid">
            {Array.from({ length: GALLERY_SLOTS }, (_, i) => (
              <div key={i} className="gallery-cell">
                <MediaPlaceholder lang={lang} text={tg.frame} />
              </div>
            ))}
          </div>
        ) : (
          // Nine fixed 4:5 frames; a new photo fades in over the old one.
          <div className="home-gallery-grid home-rotator" {...galleryHoldHandlers}>
            {gallerySlots.items.map((p, i) => {
              const old = gallerySlots.prev?.[i];
              const swap = Boolean(old && old.id !== p.id);
              return (
                <button key={i} type="button" className="gallery-cell" style={{ '--i': i }} onClick={() => openGalleryPhoto(p)}>
                  <img key={p.id} src={mediaUrl(p.thumb)} alt={p.alt} loading="lazy" decoding="async" />
                  {swap && <img key={old.id} className="home-rot-out" src={mediaUrl(old.thumb)} alt="" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Menyja: after Galeria, like the navigation */}
      <section id="menu" ref={menuSectionRef} className="home-section section home-menu">
        <Link to="/menu" className="btn btn-primary home-section-link">
          {b.menu}
        </Link>
        <p className="home-section-desc">{menuText}</p>
        {menuCategories === null ? (
          <p className="home-loading">{tm.loading}</p>
        ) : menuSlots.items.length === 0 ? null : (
          // Six fixed slots: only their content changes, so the cards never move or resize.
          <ul className="menu-list home-menu-list home-rotator" {...menuHoldHandlers}>
            {menuSlots.items.map((item, i) => {
              const old = menuSlots.prev?.[i];
              const swap = Boolean(old && old.id !== item.id);
              return (
                <li key={i} className="menu-item home-rot-card" style={{ '--i': i }}>
                  {swap && <MenuFace key={old.id} item={old} out />}
                  <MenuFace key={item.id} item={item} animate={swap} />
                  <button
                    type="button"
                    className="home-menu-item-hit"
                    aria-label={`${item.name} (${item.categoryName})`}
                    onClick={() => openMenuItem(item)}
                  />
                </li>
              );
            })}
          </ul>
        )}
        {/* Opens the Menu at Drinks (draft beer first, when there is any). */}
        <Link to="/menu?pije" className="home-draft-btn">
          <span className="home-draft-icon" aria-hidden="true">
            {draftCategory ? <Beer size={26} /> : <Wine size={26} />}
          </span>
          <span className="home-draft-text">
            <strong>{draftCategory ? t.draft : t.drinks}</strong>
            <span>{draftCategory ? t.draftText : t.drinksText}</span>
          </span>
        </Link>
        {/* Four small photos of the draft beers, straight from Menu → Birrat Draft (a photo added in Admin appears here by itself). */}
        {draftBeers.length > 0 && (
          <ul className="home-draft-beers">
            {draftBeers.map((beer) => (
              <li key={beer.id}>
                <Link to="/menu?pije" className="home-draft-beer" aria-label={beer.name.trim()}>
                  <span className="home-draft-beer-photo">
                    {beer.image ? (
                      <img src={mediaUrl(menuPhoto(beer, 'small'))} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <MediaPlaceholder size="thumb" lang={lang} />
                    )}
                  </span>
                  <span className="home-draft-beer-name">{beer.name.trim()}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 4. Historia: button → text → photo */}
      <section id="historia" className="home-section section home-about">
        <div className="home-about-intro">
          <Link to="/about" className="btn btn-primary home-section-link">
            {b.ourStory}
          </Link>
          <p className="home-section-desc">{storyText}</p>
        </div>
        <div className="home-about-grid">
          <div className="home-about-text">
            <div className="highlights">
              {highlights.map(({ title, text }, i) => {
                const Icon = highlightIcons[i];
                return (
                  <div key={i} className="highlight-card">
                    <span className="highlight-icon">
                      <Icon size={26} aria-hidden="true" />
                    </span>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                );
              })}
            </div>
          </div>
          {storyImage ? (
            <img src={mediaUrl(storyImage)} alt="Seven Summits Lounge" loading="lazy" decoding="async" />
          ) : (
            <div className="home-story-empty">
              <MediaPlaceholder size="viewer" lang={lang} text={t.storyFrame} />
            </div>
          )}
        </div>
      </section>

      {/* 5. Kontakti: button → text → content */}
      <section id="kontakt" className="home-section section home-contact">
        <Link to="/contact" className="btn btn-primary home-section-link">
          {b.contactUs}
        </Link>
        <p className="home-section-desc">{tc.subtitle}</p>

        <div className="contact-block home-contact-block">
          <p>{tc.callText}</p>
          <a className="btn btn-outline" href={`tel:${phone}`}>
            <Phone size={18} aria-hidden="true" />
            {tc.callTitle}
          </a>
        </div>

        <div className="contact-block home-contact-block">
          <div className="contact-info-row">
            <MapPin size={22} aria-hidden="true" />
            <div>
              <strong>{tc.address}</strong>
              <p>{settings.address}</p>
            </div>
          </div>
          <div className="contact-info-row">
            <Clock size={22} aria-hidden="true" />
            <div>
              <strong>{tc.hours}</strong>
              <p className="hours">{settings.hours}</p>
            </div>
          </div>
          <DirectionsLink className="btn btn-outline" locatingLabel={b.locating}>
            <Navigation size={18} aria-hidden="true" />
            {b.directions}
          </DirectionsLink>
        </div>

        {/* Same Review button and link as the Contact page. */}
        {settings.review_url && (
          <div className="contact-block home-contact-block">
            <p>{tc.reviewText}</p>
            <a className="btn btn-outline" href={settings.review_url} target="_blank" rel="noopener noreferrer">
              <Star size={18} aria-hidden="true" />
              {tc.reviewButton}
            </a>
          </div>
        )}
      </section>

      {preview.items.length > 0 && (
        <MediaViewer
          variant={preview.type === 'gallery' ? 'gallery' : 'menu'}
          items={preview.items}
          index={preview.index}
          categoryName={preview.categoryName}
          onClose={closePreview}
          onChange={(index) => setPreview((p) => ({ ...p, index }))}
        />
      )}
    </div>
  );
}
