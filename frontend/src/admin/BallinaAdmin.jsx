import { useEffect, useState } from 'react';
import { adminFetch, adminUploadWithProgress } from '../api';
import { videoStatusText, videoStatusKey } from '../adminTranslations';
import { mediaUrl } from '../media';
import MediaPlaceholder from '../components/MediaPlaceholder';
import { MAX_VIDEO_BYTES, VIDEO_TOO_LARGE } from '../limits';
import { ui } from '../translations';
import { useSettingsForm } from './useSettingsForm';
import { LegalBlocks } from './LegalAdmin';
import { sortedMenu } from '../menuOrder';

// Ballina: everything on the homepage that is not Menu, Gallery or Contact data, in four sections:
// A. homepage video, B. homepage texts / cards / Historia picture, C. which food category the
// homepage Menu preview shows, D. Privacy Policy, Terms of Use and Copyright (the same editor as
// /admin/legal). Each section saves only its own settings, so one never overwrites another.
// Menu and Gallery previews on the homepage keep using their own records (no copies here).
const LANGS = [
  { code: 'sq', label: 'Shqip' },
  { code: 'en', label: 'English' }
];
// B. The video (A), the homepage Menu category (C) and the legal texts (D) are saved by their own
// sections, so this form never touches them.
const TEXT_KEYS = [
  'site_name_sq', 'site_name_en', 'tagline_sq', 'tagline_en', 'home_intro_sq', 'home_intro_en',
  'home_menu_text_sq', 'home_menu_text_en', 'home_gallery_text_sq', 'home_gallery_text_en',
  'home_story_text_sq', 'home_story_text_en', 'home_highlights_sq', 'home_highlights_en', 'home_story_image'
];
const MENU_KEYS = ['home_menu_category', 'home_schedule_breakfast', 'home_schedule_offers', 'home_schedule_mains'];
// The three periods of the homepage Menu (Kosovo time). Same order as homeRotation.js scheduledSlot.
const PERIODS = [
  { key: 'home_schedule_breakfast', time: '07:00 – 10:59', label: 'Mëngjesi' },
  { key: 'home_schedule_offers', time: '11:00 – 12:59', label: 'Dreka' },
  { key: 'home_schedule_mains', time: '13:00 – 06:59', label: 'Darka' }
];
const HOME_SLOTS = 6; // cards in the homepage Menu preview

const SECTIONS = [
  { id: 'ballina-video', label: 'Videoja' },
  { id: 'ballina-tekstet', label: 'Tekstet' },
  { id: 'ballina-menyja', label: 'Menyja në Ballinë' },
  { id: 'ballina-ligjore', label: 'Policy, Terms & Copyright' }
];

/** C. Which FOOD category the homepage Menu preview shows (only that one, up to six cards at a time). */
function HomeMenuCategory() {
  const { data, set, save, saving, loaded, msg, ok } = useSettingsForm(MENU_KEYS, 'ballina');
  const [categories, setCategories] = useState(null);
  const [items, setItems] = useState([]);

  useEffect(() => {
    adminFetch('/categories').then(setCategories).catch(() => setCategories([]));
    adminFetch('/items').then(setItems).catch(() => setItems([]));
  }, []);

  // Only food categories, in the public Menu's order (the first one is the default).
  const food = categories ? sortedMenu(categories).food : [];
  const savedId = Number(data.home_menu_category) || 0;
  const chosen = food.find((c) => c.id === savedId) || null;
  const effective = chosen || food[0] || null;
  const published = effective ? items.filter((i) => i.category_id === effective.id && i.available) : [];
  const withoutPhoto = published.filter((i) => !i.image).length;
  const n = published.length;

  let note = '';
  if (effective) {
    const name = `«${effective.name}»`;
    if (n === 0) note = `${name} nuk ka asnjë artikull të publikuar: pjesa e Menysë në Ballinë do të jetë bosh.`;
    else if (n < HOME_SLOTS) {
      note = `${name} ka vetëm ${n} artikuj të publikuar, prandaj Ballina shfaq vetëm ${n} karta (jo ${HOME_SLOTS}). Nuk shtohen artikuj nga kategori të tjera.`;
    } else if (n === HOME_SLOTS) note = `${name} ka ${n} artikuj: Ballina i shfaq të gjashtët, pa rrotullim.`;
    else note = `${name} ka ${n} artikuj: Ballina shfaq ${HOME_SLOTS} njëherësh dhe çdo 7 sekonda kalon te ${HOME_SLOTS} të tjerët, vetëm brenda kësaj kategorie.`;
  }

  return (
    <>
    <form id="ballina-menyja" className="admin-form ballina-block ballina-section" onSubmit={save}>
      <h2>Kategoria e Menysë që shfaqet në Ballinë</h2>
      <p className="admin-hint">
        Ballina shfaq vetëm artikujt e kategorisë së zgjedhur (vetëm ushqime), deri në {HOME_SLOTS} karta me foto njëherësh.
      </p>
      {msg && <p className={ok ? 'admin-msg' : 'admin-error'}>{msg}</p>}
      <label>
        Kategoria
        <select
          value={chosen ? String(chosen.id) : ''}
          onChange={(e) => set('home_menu_category', e.target.value)}
          disabled={!loaded || !categories}
        >
          <option value="">Parazgjedhja{food[0] ? ` (${food[0].name})` : ''}</option>
          {food.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {savedId > 0 && !chosen && categories && (
        <p className="admin-error">Kategoria e ruajtur më parë nuk ekziston më; Ballina shfaq tani «{effective?.name}».</p>
      )}
      {note && <p className={n < HOME_SLOTS ? 'admin-error ballina-menu-note' : 'admin-hint ballina-menu-note'}>{note}</p>}
      {withoutPhoto > 0 && (
        <p className="admin-hint">{withoutPhoto} prej tyre nuk kanë foto (shfaqen me vendin bosh të fotos, si në Menu).</p>
      )}

      <h3>Orari i Menysë në Ballinë (ora e Kosovës)</h3>
      <p className="admin-hint">
        Ballina ndërron kategorinë vetë sipas orës. Një periudhë pa kategori përdor kategorinë e mësipërme.
      </p>
      <div className="ballina-schedule">
        {PERIODS.map(({ key, time, label }) => {
          const id = Number(data[key]) || 0;
          const missing = id > 0 && categories && !food.some((c) => c.id === id);
          return (
            <label key={key}>
              <span>
                <strong>{time}</strong> · {label}
              </span>
              <select value={id && !missing ? String(id) : ''} onChange={(e) => set(key, e.target.value)} disabled={!loaded || !categories}>
                <option value="">
                  Kategoria e mësipërme
                </option>
                {food.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>

      <button type="submit" className="admin-primary-btn" disabled={saving || !loaded}>
        {saving ? 'Duke u ruajtur…' : 'Ruaj kategoritë dhe orarin'}
      </button>
    </form>
    </>
  );
}

const isOk = (m) => m.startsWith('Ruajtur') || m.startsWith('Anuluar') || m.startsWith('Videoja') || m.startsWith('Në pritje');

function defaultCards(lang) {
  return ui[lang].home.highlights.map(({ title, text }) => ({ title, text }));
}

function readCards(value, lang) {
  try {
    const cards = JSON.parse(value);
    if (Array.isArray(cards) && cards.length) return cards.map((c) => ({ title: c.title || '', text: c.text || '' }));
  } catch {
    /* empty or invalid: show the default cards */
  }
  return defaultCards(lang);
}

function galleryPhotoUrls(row) {
  let v = {};
  try {
    v = row.variants ? JSON.parse(row.variants) : {};
  } catch {
    v = {};
  }
  return { value: v.medium || row.image, thumb: v.small || row.thumb || row.image };
}

const srcList = (v) => String(v || '').split(',').filter(Boolean);
// Rotation entries that are not video files are Gallery photos: each one shows for 2 seconds.
const isPhoto = (src) => !/\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(src || ''));

/**
 * Homepage video. The owner ticks one or more Gallery videos: the homepage plays them in that
 * order, one after another, and starts again (hero_videos). None ticked: the one video uploaded
 * here plays on a loop (hero_video); without one, every ready Gallery video plays in random order.
 */
function HeroVideo({ current, currentList, onChanged, onListChanged }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadPct, setUploadPct] = useState(null);
  // Latest Ballina upload being optimized by the queue (null when none).
  const [heroJob, setHeroJob] = useState(null);
  const [msg, setMsg] = useState('');
  const [videos, setVideos] = useState([]);
  // Ticked videos not saved yet (null = no change), and the one shown in the player above.
  const [draft, setDraft] = useState(null);
  const [focus, setFocus] = useState(null);
  const saved = srcList(currentList).filter((src) => videos.some((v) => v.src === src));
  const selected = draft ?? saved;
  const dirty = draft !== null && draft.join(',') !== saved.join(',');
  // Like the homepage: with several videos ticked the player above plays them in order and
  // moves on by itself. A clicked video (focus) or a new upload (preview) is shown on its own.
  const [playIndex, setPlayIndex] = useState(0);
  const rotating = !preview && !focus && selected.length > 1;
  const playing = rotating ? selected[playIndex % selected.length] : focus || selected[0] || current || videos[0]?.src || '';
  const selectedKey = selected.join(',');
  useEffect(() => setPlayIndex(0), [selectedKey]);
  // A photo in the preview rotation also moves on after 2 seconds, like on the homepage.
  const playingPhoto = !preview && isPhoto(playing);
  useEffect(() => {
    if (!rotating || !playingPhoto) return undefined;
    const t = setTimeout(() => setPlayIndex((i) => (i + 1) % selected.length), 2000);
    return () => clearTimeout(t);
  }, [rotating, playingPhoto, playIndex, selected.length]);

  useEffect(() => {
    // Only optimized (ready) Gallery videos can be chosen for the homepage.
    adminFetch('/videos').then((v) => setVideos(v.filter((x) => x.status === 'ready'))).catch(() => setVideos([]));
    adminFetch('/hero-video/job').then((r) => r.job && ['waiting', 'active', 'failed'].includes(r.job.state) && setHeroJob(r.job)).catch(() => {});
  }, []);

  // Free the local preview when it is replaced or the page closes.
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function choose(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_VIDEO_BYTES) {
      setMsg(VIDEO_TOO_LARGE);
      return;
    }
    setMsg('');
    setDraft(null);
    setFocus(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function cancel() {
    setFile(null);
    setPreview('');
    setMsg('Anuluar. Videoja aktuale nuk ndryshoi.');
  }

  async function upload() {
    setBusy(true);
    setMsg('');
    try {
      const fd = new FormData();
      fd.set('video', file);
      setUploadPct(0);
      const r = await adminUploadWithProgress('/hero-video', fd, setUploadPct).finally(() => setUploadPct(null));
      setHeroJob(r.job);
      setFile(null);
      setPreview('');
      setMsg(`${videoStatusText.sq.active} Videoja aktuale mbetet në Ballinë derisa e reja të jetë gati.`);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Poll the queue every 3 s while the Ballina upload is waiting or being processed.
  const heroJobLive = heroJob && (heroJob.state === 'waiting' || heroJob.state === 'active');
  useEffect(() => {
    if (!heroJobLive) return undefined;
    const t = setInterval(() => {
      adminFetch('/hero-video/job')
        .then(({ job }) => {
          if (!job) return;
          setHeroJob(job);
          if (job.state === 'done') {
            onChanged(job.src);
            onListChanged(''); // the uploaded video replaces any rotation
            setMsg(`${videoStatusText.sq.ready}. Ruajtur: shfaqet tani në Ballinë.`);
          }
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(t);
  }, [heroJobLive, onChanged, onListChanged]);

  async function retryHero() {
    setBusy(true);
    try {
      await adminFetch(`/video-jobs/${heroJob.id}/retry`, { method: 'POST' });
      setHeroJob({ ...heroJob, state: 'waiting', error: null });
      setMsg(videoStatusText.sq.waiting);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  // Tick / untick a Gallery video; ticking also shows it in the player above.
  function toggle(src) {
    setMsg('');
    const on = selected.includes(src);
    setDraft(on ? selected.filter((s) => s !== src) : [...selected, src]);
    setFocus(on ? null : src);
  }

  function useSingle() {
    setMsg('');
    setDraft([]);
    setFocus(current || null);
  }

  async function saveList() {
    const value = selected.join(',');
    setBusy(true);
    setMsg('');
    try {
      await adminFetch('/settings?section=ballina', { method: 'PUT', body: { hero_videos: value } });
      onListChanged(value);
      setDraft(null);
      setFocus(null); // back to the rotation, as the homepage plays it
      setMsg(
        selected.length > 1
          ? `Ruajtur. Ballina ndërron ${selected.length} video.`
          : selected.length === 1
            ? 'Ruajtur. Ballina luan tani vetëm këtë video.'
            : current
              ? 'Ruajtur. Ballina luan tani videon e ngarkuar këtu.'
              : 'Ruajtur. Ballina luan tani të gjitha videot e Galerisë.'
      );
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-form ballina-block">
      <h2>Videoja e Ballinës</h2>
      <p className="admin-hint">
        {preview
          ? 'Shikim paraprak i videos së re, ende e paruajtur.'
          : focus
            ? 'Shikim paraprak i videos së klikuar.'
            : rotating
              ? `Videoja ${(playIndex % selected.length) + 1} nga ${selected.length}: ndërrohen automatikisht si në Ballinë.`
              : playing
                ? 'Videoja që shfaqet tani në Ballinë.'
                : 'Ende nuk ka video. Ballina shfaq një kornizë bosh me mbishkrim.'}
      </p>
      {!preview && !playing ? (
        <div className="hero-video-preview hero-video-preview--empty">
          <MediaPlaceholder type="video" size="viewer" />
        </div>
      ) : playingPhoto ? (
        <img key={playing} className="hero-video-preview" src={mediaUrl(playing)} alt="" style={{ objectFit: 'contain', background: '#000' }} />
      ) : (
      <video
        key={preview || playing}
        className="hero-video-preview"
        src={preview || mediaUrl(playing)}
        controls
        muted
        playsInline
        autoPlay={rotating}
        loop={!rotating}
        preload={rotating ? 'auto' : 'metadata'}
        onEnded={() => rotating && setPlayIndex((i) => (i + 1) % selected.length)}
        onError={() => rotating && setPlayIndex((i) => (i + 1) % selected.length)}
      />
      )}
      {msg && <p className={isOk(msg) ? 'admin-msg' : 'admin-error'}>{msg}</p>}
      {heroJob && heroJob.state !== 'done' && (
        <p className={`video-status video-status--${videoStatusKey(null, heroJob)}`} role="status" title={videoStatusText.en[videoStatusKey(null, heroJob)]}>
          {videoStatusText.sq[videoStatusKey(null, heroJob)]}
          {heroJob.state === 'failed' && heroJob.error ? `: ${heroJob.error}` : ''}
          {heroJob.state === 'failed' && (
            <button type="button" className="btn btn-outline" onClick={retryHero} disabled={busy} style={{ marginLeft: 8 }}>
              {videoStatusText.sq.retry}
            </button>
          )}
        </p>
      )}

      {file ? (
        <div className="ballina-actions">
          <p className="admin-hint">
            {file.name} · {(file.size / 1048576).toFixed(1)} MB
          </p>
          <button type="button" className="admin-primary-btn" onClick={upload} disabled={busy}>
            {uploadPct !== null ? `${videoStatusText.sq.uploading} ${Math.round(uploadPct * 100)}%` : busy ? 'Duke u ngarkuar…' : 'Ruaj videon e re'}
          </button>
          <button type="button" className="btn btn-outline" onClick={cancel} disabled={busy}>
            Anulo
          </button>
        </div>
      ) : (
        <>
          {videos.length > 0 && (
            <>
              <h3>Videot e Galerisë në Ballinë</h3>
              <p className="admin-hint">
                Klikoni videot që doni në Ballinë; numri tregon radhën.{' '}
                {current
                  ? 'Pa asnjë të zgjedhur, Ballina luan videon e ngarkuar këtu.'
                  : 'Pa asnjë të zgjedhur, Ballina luan të gjitha videot e Galerisë, në radhë të rastësishme.'}
              </p>
              <div className="story-picker video-picker" role="group" aria-label="Videot e Galerisë në Ballinë">
                {videos.map((v) => {
                  const order = selected.indexOf(v.src);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={order >= 0}
                      aria-label={v.title || `Video ${v.id}`}
                      title={v.title || ''}
                      className={order >= 0 ? 'active' : ''}
                      onClick={() => toggle(v.src)}
                      disabled={busy}
                    >
                      {order >= 0 && <span className="video-picker-order">{order + 1}</span>}
                      {v.thumb ? <img src={mediaUrl(v.thumb)} alt="" loading="lazy" /> : <video src={mediaUrl(v.src)} muted preload="metadata" />}
                    </button>
                  );
                })}
              </div>
              <div className="ballina-actions">
                <button type="button" className="admin-primary-btn" onClick={saveList} disabled={busy || !dirty}>
                  Ruaj zgjedhjen
                </button>
                {selected.length > 0 && (
                  <button type="button" className="btn btn-outline" onClick={useSingle} disabled={busy}>
                    Hiq të gjitha zgjedhjet
                  </button>
                )}
              </div>
            </>
          )}
          <label>
            Ose ngarko një video të re (MP4, WebM ose MOV, deri në 150 MB)
            <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={choose} disabled={busy} />
          </label>
        </>
      )}
    </section>
  );
}

function TextPair({ title, hint, base, data, set, rows, defaults }) {
  return (
    <>
      <h2>{title}</h2>
      {hint && <p className="admin-hint">{hint}</p>}
      {LANGS.map(({ code, label }) => {
        const key = `${base}_${code}`;
        const props = {
          value: data[key] || '',
          onChange: (e) => set(key, e.target.value),
          placeholder: defaults?.[code] || ''
        };
        return (
          <label key={key}>
            {label}
            {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
          </label>
        );
      })}
    </>
  );
}

export default function BallinaAdmin() {
  const { data, set, save, saving, loaded, msg, ok } = useSettingsForm(TEXT_KEYS, 'ballina');
  const [photos, setPhotos] = useState([]);

  useEffect(() => {
    adminFetch('/gallery').then(setPhotos).catch(() => setPhotos([]));
  }, []);

  function setCard(lang, i, field, value) {
    const cards = readCards(data[`home_highlights_${lang}`], lang);
    cards[i] = { ...cards[i], [field]: value };
    set(`home_highlights_${lang}`, JSON.stringify(cards));
  }

  const storyImage = data.home_story_image || '';
  const sectionDefaults = (key) => ({ sq: ui.sq[key[0]][key[1]], en: ui.en[key[0]][key[1]] });

  return (
    <div className="admin-page">
      <h1>Ballina</h1>
      <p className="admin-lead">
        Faqja kryesore: videoja, tekstet, kartat, fotoja e Historisë, kategoria e Menysë në Ballinë dhe Policy, Terms &amp; Copyright.
      </p>
      <nav className="ballina-nav" aria-label="Pjesët e Ballinës">
        {SECTIONS.map(({ id, label }) => (
          <button key={id} type="button" className="btn btn-outline" onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
            {label}
          </button>
        ))}
      </nav>

      {/* A. Homepage video */}
      <div id="ballina-video" className="ballina-section">
        <HeroVideo
          current={data.hero_video}
          currentList={data.hero_videos}
          onChanged={(src) => set('hero_video', src)}
          onListChanged={(value) => set('hero_videos', value)}
        />
      </div>

      {/* B. Homepage texts, cards and Historia picture */}
      <form id="ballina-tekstet" className="admin-form ballina-block ballina-section" onSubmit={save}>
        <h2 className="ballina-section-title">Tekstet e Ballinës</h2>
        {msg && <p className={ok ? 'admin-msg' : 'admin-error'}>{msg}</p>}
        <TextPair title="Emri" base="site_name" data={data} set={set} />
        <TextPair title="Slogani" hint="Shfaqet vetëm në fillim të Ballinës." base="tagline" data={data} set={set} />
        <TextPair title="Teksti i shkurtër" base="home_intro" data={data} set={set} rows={3} />
        <TextPair
          title="Teksti te pjesa Menyja"
          hint="Bosh = teksti aktual i faqes (shfaqet si sugjerim)."
          base="home_menu_text"
          data={data}
          set={set}
          rows={2}
          defaults={sectionDefaults(['home', 'menuIntro'])}
        />
        <TextPair
          title="Teksti te pjesa Galeria"
          base="home_gallery_text"
          data={data}
          set={set}
          rows={2}
          defaults={sectionDefaults(['gallery', 'subtitle'])}
        />
        <TextPair
          title="Teksti te pjesa Historia"
          base="home_story_text"
          data={data}
          set={set}
          rows={2}
          defaults={sectionDefaults(['home', 'visitText'])}
        />

        <h2>Kartat te pjesa Historia</h2>
        {LANGS.map(({ code, label }) => (
          <fieldset key={code} className="ballina-cards">
            <legend>{label}</legend>
            {readCards(data[`home_highlights_${code}`], code).map((card, i) => (
              <div key={i} className="ballina-card">
                <input
                  aria-label={`${label}, karta ${i + 1}, titulli`}
                  value={card.title}
                  maxLength={80}
                  onChange={(e) => setCard(code, i, 'title', e.target.value)}
                />
                <textarea
                  aria-label={`${label}, karta ${i + 1}, teksti`}
                  rows={2}
                  value={card.text}
                  maxLength={300}
                  onChange={(e) => setCard(code, i, 'text', e.target.value)}
                />
              </div>
            ))}
          </fieldset>
        ))}

        <h2>Fotoja te pjesa Historia</h2>
        <p className="admin-hint">Zgjidhni një foto nga Galeria. Për foto të re, shtojeni fillimisht te Galeria.</p>
        <div className="story-picker" role="radiogroup" aria-label="Fotoja te pjesa Historia">
          <button
            type="button"
            role="radio"
            aria-checked={!storyImage}
            className={!storyImage ? 'active' : ''}
            onClick={() => set('home_story_image', '')}
            title="Pa foto"
            aria-label="Pa foto"
          >
            <MediaPlaceholder size="thumb" />
          </button>
          {photos.map((row) => {
            const { value, thumb } = galleryPhotoUrls(row);
            const active = storyImage === value;
            return (
              <button
                key={row.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={active ? 'active' : ''}
                onClick={() => set('home_story_image', value)}
                title={row.alt || ''}
              >
                <img src={mediaUrl(thumb)} alt={row.alt || ''} loading="lazy" />
              </button>
            );
          })}
        </div>

        <button type="submit" className="admin-primary-btn" disabled={saving || !loaded}>
          {saving ? 'Duke u ruajtur…' : 'Ruaj tekstet e Ballinës'}
        </button>
      </form>

      {/* C. Which food category the homepage Menu preview shows */}
      <HomeMenuCategory />

      {/* D. Privacy Policy, Terms of Use, Copyright: the same editor (and settings) as /admin/legal */}
      <section id="ballina-ligjore" className="ballina-section ballina-legal" aria-labelledby="ballina-ligjore-title">
        <h2 id="ballina-ligjore-title" className="ballina-legal-title">Policy, Terms &amp; Copyright</h2>
        <p className="admin-hint ballina-legal-hint">
          Tekstet e faqeve /privacy dhe /terms dhe Copyright-i në mes të footer-it. Çdo pjesë ruhet më vete.
        </p>
        <LegalBlocks />
      </section>
    </div>
  );
}
