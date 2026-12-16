import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Play, Plus } from 'lucide-react';
import { adminFetch, adminUpload, adminUploadWithProgress } from '../api';
import { videoStatusText, videoStatusKey } from '../adminTranslations';
import { mediaUrl } from '../media';
import { MAX_VIDEO_BYTES, VIDEO_TOO_LARGE } from '../limits';
import { formatDateSq } from './formatDate';
import ImageCropper, { FORMATS } from './ImageCropper';
import CropPreview from './CropPreview';

const cats = [
  { value: 'food', label: 'Ushqimi' },
  { value: 'drinks', label: 'Pije' },
  { value: 'interior', label: 'Brenda' },
  { value: 'exterior', label: 'Jashtë' },
  { value: 'atmosphere', label: 'Atmosfera' }
];

const ORIENTATION_LABEL = { portrait: 'Portret 4:5', landscape: 'Horizontale 4:3' };
// Shape of the large editor preview: the approved photo formats, otherwise the media's own size.
const ORIENTATION_RATIO = { portrait: 4 / 5, landscape: 4 / 3 };
const DEFAULT_RATIO = { photo: 4 / 5, video: 9 / 16 };

function videoShape(ratio) {
  if (!ratio) return 'VIDEO';
  return ratio >= 1 ? 'VIDEO · horizontale' : 'VIDEO · portret';
}

/**
 * Size of the media frame: the largest box with exactly `ratio` (width / height) that fits the space
 * really available, measured on screen (no fixed max-height):
 *  - side-by-side layout (wide screens, phones held sideways): the whole media column;
 *  - stacked layout (phones, tablets): the full width × the visible height of the scrolling area
 *    (everything above the pinned Ruaj / Anulo bar), so the media starts at the top of the screen.
 */
function useFitFrame(formRef, ratio) {
  const [size, setSize] = useState(null);
  useLayoutEffect(() => {
    const form = formRef.current;
    if (!form) return undefined;
    const pane = form.querySelector('.gal-media-pane');
    const body = form.querySelector('.gal-editor-body');
    const measure = () => {
      const sideBySide = getComputedStyle(body).display === 'contents';
      const w = pane.clientWidth;
      const h = sideBySide ? pane.clientHeight : body.clientHeight;
      if (!(w > 0 && h > 0 && ratio > 0)) return;
      const next = w / h > ratio ? { width: Math.floor(h * ratio), height: Math.floor(h) } : { width: Math.floor(w), height: Math.floor(w / ratio) };
      setSize((s) => (s && s.width === next.width && s.height === next.height ? s : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(form);
    ro.observe(body);
    ro.observe(pane);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [formRef, ratio]);
  return size;
}

/**
 * Gallery editor (Admin → Galeria only): one large rectangular frame with exactly the media's shape,
 * as big as the screen allows. Wide screens: media on the left at full screen height, title, fields and
 * Ruaj / Anulo in a column on the right. Phones / tablets: media first at the very top, title and fields
 * below (scrolling), Ruaj / Anulo pinned at the bottom. The frame only displays the media (never re-saved).
 */
function MediaEditor({ ariaLabel, title, ratio, media, side, actions, onSubmit, onBackdrop }) {
  const formRef = useRef(null);
  const size = useFitFrame(formRef, ratio);
  return (
    <div className="gal-editor-backdrop gal-editor-backdrop--media" role="dialog" aria-modal="true" aria-label={ariaLabel} onPointerDown={onBackdrop}>
      <form ref={formRef} className={`gal-editor gal-editor--media ${ratio >= 1 ? 'is-landscape' : 'is-portrait'}`} style={{ '--r': ratio }} onSubmit={onSubmit}>
        <div className="gal-editor-body">
          <div className="gal-media-pane">
            <div className="gal-media-frame" style={size ? { width: size.width, height: size.height } : undefined}>
              {media}
            </div>
          </div>
          <div className="gal-media-side">
            <header className="gal-editor-head">
              <h2>{title}</h2>
            </header>
            {side}
          </div>
        </div>
        <div className="gal-editor-actions">{actions}</div>
      </form>
    </div>
  );
}

const formatDate = formatDateSq;

/** Largest available image of a gallery row (the medium derivative when present). */
function previewSrc(p) {
  try {
    const v = p.variants ? JSON.parse(p.variants) : null;
    if (v?.medium) return v.medium;
  } catch {
    /* fall back */
  }
  return p.image || p.thumb;
}


const blankAdd = (type = 'photo') => ({ type, category: 'food', alt: '', alt_en: '', title: '', title_en: '', video: null, poster: null });

/** Photos and videos in one list, newest first (same order as the public Gallery). */
function mergeMedia(photos, videos) {
  return [
    ...photos.map((p) => ({ kind: 'photo', key: `photo-${p.id}`, row: p })),
    ...videos.map((v) => ({ kind: 'video', key: `video-${v.id}`, row: v }))
  ].sort((a, b) => (b.row.created_at ?? 0) - (a.row.created_at ?? 0) || b.row.id - a.row.id);
}

export default function GalleryAdmin() {
  const [tab, setTab] = useState('all');
  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [msg, setMsg] = useState('');
  const [msgError, setMsgError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  // Add flow, closed by default and opened only with the + button.
  // `adding` holds the form values; `rawPhoto` waits for the cropper; `pending` is the chosen { file, format, crop }.
  const [adding, setAdding] = useState(null);
  const [rawPhoto, setRawPhoto] = useState(null);
  const [pending, setPending] = useState(null);

  // Editors. `editPhoto` holds the form values; `editPhotoOriginal` the untouched row being edited.
  const [editPhoto, setEditPhoto] = useState(null);
  const [editPhotoOriginal, setEditPhotoOriginal] = useState(null);
  const [replaceRaw, setReplaceRaw] = useState(null);
  const [replacement, setReplacement] = useState(null);
  const [editVideo, setEditVideo] = useState(null);
  const [editVideoOriginal, setEditVideoOriginal] = useState(null);
  const [newPoster, setNewPoster] = useState(null);
  // Real width/height ratio of media without a fixed format (older photos, videos), by URL.
  const [natural, setNatural] = useState({});
  // Real upload progress of a video (0..1), null when no video is uploading.
  const [uploadPct, setUploadPct] = useState(null);
  // Videos that finished processing while this page was open: shown as «Videoja është gati».
  const [justReady, setJustReady] = useState({});

  // While any video is waiting or being processed, refresh the list every 3 s. Stops when all are
  // ready/failed or when the page is closed.
  const processingKey = videos.filter((v) => v.status === 'processing').map((v) => v.id).join(',');
  useEffect(() => {
    if (!processingKey) return undefined;
    const ids = processingKey.split(',').map(Number);
    const t = setInterval(() => {
      adminFetch('/videos')
        .then((v) => {
          const done = v.filter((x) => ids.includes(x.id) && x.status === 'ready').map((x) => x.id);
          if (done.length) setJustReady((r) => ({ ...r, ...Object.fromEntries(done.map((id) => [id, true])) }));
          setVideos(v);
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(t);
  }, [processingKey]);

  async function retryVideo(v) {
    if (!v.job?.id) return;
    await run(async () => {
      await adminFetch(`/video-jobs/${v.job.id}/retry`, { method: 'POST' });
      await load();
      say(videoStatusText.sq.waiting);
    });
  }

  function noteRatio(src, width, height) {
    if (width > 0 && height > 0) setNatural((n) => (n[src] === width / height ? n : { ...n, [src]: width / height }));
  }

  // Local preview of a video chosen in the add form (nothing is uploaded until «Ruaj»).
  const addVideoUrl = useMemo(() => (adding?.video ? URL.createObjectURL(adding.video) : ''), [adding?.video]);
  useEffect(() => () => addVideoUrl && URL.revokeObjectURL(addVideoUrl), [addVideoUrl]);

  function say(text, isError = false) {
    setMsgError(isError);
    setMsg(text);
  }

  function showError(err) {
    if (err.message === 'LOGIN_REQUIRED') return;
    say(err.error_en ? `${err.message} ${err.error_en}` : err.message, true);
  }

  async function load() {
    // Both lists come back newest first, the same order as the public Gallery.
    const [p, v] = await Promise.all([adminFetch('/gallery'), adminFetch('/videos')]);
    setPhotos(p);
    setVideos(v);
    return { p, v };
  }

  async function run(action) {
    setMsg('');
    setMsgError(false);
    setBusy(true);
    try {
      await action();
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    load()
      .catch(showError)
      .finally(() => setLoading(false));
  }, []);

  // --- Add (only after pressing +) ---
  function openAdd() {
    setEditPhoto(null);
    setEditVideo(null);
    setMsg('');
    setPending(null);
    setRawPhoto(null);
    setAdding(blankAdd(tab === 'videos' ? 'video' : 'photo'));
  }

  function closeAdd() {
    // Discards everything chosen so far; nothing has been sent to the server.
    setAdding(null);
    setPending(null);
    setRawPhoto(null);
    if (msgError) setMsg('');
  }

  function pickPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setRawPhoto(file);
  }

  function pickVideo(e) {
    const file = e.target.files?.[0] || null;
    if (file && file.size > MAX_VIDEO_BYTES) {
      e.target.value = '';
      setAdding((a) => ({ ...a, video: null }));
      say(VIDEO_TOO_LARGE, true);
      return;
    }
    if (msgError) setMsg('');
    setAdding((a) => ({ ...a, video: file }));
  }

  async function saveAdd(e) {
    e.preventDefault();
    if (!adding || busy) return;
    if (adding.type === 'photo' && !pending) {
      say('Zgjidhni një foto.', true);
      return;
    }
    if (adding.type === 'video' && !adding.video) {
      say('Zgjidhni një video.', true);
      return;
    }
    if (adding.type === 'video' && adding.video.size > MAX_VIDEO_BYTES) {
      say(VIDEO_TOO_LARGE, true);
      return;
    }
    const type = adding.type;
    await run(async () => {
      const fd = new FormData();
      fd.set('category', adding.category);
      if (type === 'photo') {
        // The original file goes up; the server crops and derives every size.
        fd.set('image', pending.file);
        fd.set('format', pending.format);
        fd.set('crop', JSON.stringify(pending.crop));
        fd.set('alt', adding.alt);
        fd.set('alt_en', adding.alt_en);
        await adminUpload('/gallery', fd);
      } else {
        fd.set('video', adding.video);
        fd.set('title', adding.title);
        fd.set('title_en', adding.title_en);
        setUploadPct(0);
        const created = await adminUploadWithProgress('/videos', fd, setUploadPct).finally(() => setUploadPct(null));
        if (adding.poster && created?.id) {
          const pfd = new FormData();
          pfd.set('thumb', adding.poster);
          await adminUpload(`/videos/${created.id}/thumb`, pfd);
        }
      }
      setAdding(null);
      setPending(null);
      setRawPhoto(null);
      await load();
      setTab(type === 'photo' ? 'photos' : 'videos');
      say(type === 'photo' ? 'Fotoja u shtua me sukses.' : `Videoja u ngarkua. ${videoStatusText.sq.active} Shfaqet në faqe kur të jetë gati.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // --- Photo editor ---
  function openPhotoEditor(p) {
    setEditVideo(null);
    setAdding(null);
    setEditPhotoOriginal(p);
    setEditPhoto({ ...p });
    setReplacement(null);
    setReplaceRaw(null);
  }

  function closePhotoEditor() {
    // Discards unsaved fields and any chosen replacement; nothing was sent to the server yet.
    setEditPhoto(null);
    setEditPhotoOriginal(null);
    setReplacement(null);
    setReplaceRaw(null);
  }

  function pickReplacement(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setReplaceRaw(file);
  }

  async function savePhoto(e) {
    e.preventDefault();
    if (!editPhoto || busy) return;
    await run(async () => {
      if (replacement) {
        // The server only swaps the photo after the new one is fully processed and saved.
        const fd = new FormData();
        fd.set('image', replacement.file);
        fd.set('format', replacement.format);
        fd.set('crop', JSON.stringify(replacement.crop));
        await adminUpload(`/gallery/${editPhoto.id}/image`, fd);
      }
      await adminFetch(`/gallery/${editPhoto.id}`, { method: 'PUT', body: editPhoto });
      const wasReplaced = Boolean(replacement);
      closePhotoEditor();
      await load();
      say(wasReplaced ? 'Fotoja u zëvendësua me sukses.' : 'Ndryshimet u ruajtën me sukses.');
    });
  }

  async function deletePhoto(id) {
    if (!confirm('Fshini këtë foto?')) return;
    await run(async () => {
      await adminFetch(`/gallery/${id}`, { method: 'DELETE' });
      if (editPhoto?.id === id) closePhotoEditor();
      await load();
      say('Fotoja u fshi me sukses.');
    });
  }

  // --- Video editor ---
  function openVideoEditor(v) {
    setEditPhoto(null);
    setAdding(null);
    setEditVideoOriginal(v);
    setEditVideo({ ...v });
    setNewPoster(null);
  }

  function closeVideoEditor() {
    setEditVideo(null);
    setEditVideoOriginal(null);
    setNewPoster(null);
  }

  async function saveVideo(e) {
    e.preventDefault();
    if (!editVideo || busy) return;
    await run(async () => {
      if (newPoster) {
        const fd = new FormData();
        fd.set('thumb', newPoster);
        await adminUpload(`/videos/${editVideo.id}/thumb`, fd);
      }
      await adminFetch(`/videos/${editVideo.id}`, { method: 'PUT', body: editVideo });
      closeVideoEditor();
      await load();
      say('Ndryshimet u ruajtën me sukses.');
    });
  }

  async function deleteVideo(id) {
    if (!confirm('Fshini këtë video?')) return;
    await run(async () => {
      await adminFetch(`/videos/${id}`, { method: 'DELETE' });
      if (editVideo?.id === id) closeVideoEditor();
      await load();
      say('Videoja u fshi me sukses.');
    });
  }

  const editorOpen = Boolean(editPhoto || editVideo || adding);
  useEffect(() => {
    if (!editorOpen) return undefined;
    function onKey(e) {
      // Same as pressing «Anulo»: not while saving, and not while the cropper is on top.
      if (e.key === 'Escape' && !replaceRaw && !rawPhoto && !busy) {
        closePhotoEditor();
        closeVideoEditor();
        closeAdd();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editorOpen, replaceRaw, rawPhoto, busy]);

  // Clicking/tapping the dark area around a box closes it, exactly like «Anulo». Only a press that
  // STARTS on the backdrop counts, so selecting text inside the box and releasing outside does not close it.
  function closeOnBackdrop(e, close) {
    if (e.target === e.currentTarget && !busy && !replaceRaw && !rawPhoto) close();
  }

  const categorySelect = (value, onChange) => (
    <label>
      Kategoria
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {cats.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  );

  function photoCard(p) {
    return (
      <article key={`photo-${p.id}`} className="gal-card">
        <button type="button" className="gal-card-media" onClick={() => openPhotoEditor(p)} aria-label={`Ndrysho: ${p.alt || 'foto'}`}>
          <img src={mediaUrl(p.thumb)} alt="" loading="lazy" />
          <span className="gal-badge">{ORIENTATION_LABEL[p.orientation] || 'Foto'}</span>
        </button>
        <div className="gal-card-body">
          <strong className={p.alt ? '' : 'muted'}>{p.alt || 'Pa përshkrim'}</strong>
          <span>{formatDate(p.created_at)}</span>
        </div>
        <div className="gal-card-actions">
          <button type="button" onClick={() => openPhotoEditor(p)}>
            Ndrysho
          </button>
          <button type="button" className="danger" disabled={busy} onClick={() => deletePhoto(p.id)}>
            Fshij
          </button>
        </div>
      </article>
    );
  }

  function videoStatusLine(v) {
    const key = videoStatusKey(v.status, v.job);
    if (key === 'ready' && !justReady[v.id]) return null;
    const pos = key === 'waiting' && v.job?.position ? ` (${v.job.position})` : '';
    return (
      <span className={`video-status video-status--${key}`} role="status" title={videoStatusText.en[key]}>
        {videoStatusText.sq[key]}
        {pos}
        {key === 'failed' && v.error ? `: ${v.error}` : ''}
      </span>
    );
  }

  function videoCard(v) {
    return (
      <article key={`video-${v.id}`} className="gal-card">
        <button type="button" className="gal-card-media" onClick={() => openVideoEditor(v)} disabled={v.status !== 'ready'} aria-label={`Ndrysho: ${v.title || 'video'}`}>
          {v.thumb ? <img src={mediaUrl(v.thumb)} alt="" loading="lazy" /> : <span className="gal-noposter"><Film size={32} aria-hidden="true" /></span>}
          <span className="gal-badge gal-badge--video">
            <Play size={11} fill="currentColor" aria-hidden="true" /> VIDEO
          </span>
        </button>
        <div className="gal-card-body">
          <strong className={v.title ? '' : 'muted'}>{v.title || 'Pa titull'}</strong>
          <span>{formatDate(v.created_at)}</span>
          {videoStatusLine(v)}
        </div>
        <div className="gal-card-actions">
          {v.status === 'failed' && v.job?.id && (
            <button type="button" disabled={busy} onClick={() => retryVideo(v)}>
              {videoStatusText.sq.retry}
            </button>
          )}
          <button type="button" onClick={() => openVideoEditor(v)} disabled={v.status !== 'ready'}>
            Ndrysho
          </button>
          <button type="button" className="danger" disabled={busy} onClick={() => deleteVideo(v.id)}>
            Fshij
          </button>
        </div>
      </article>
    );
  }

  const shown =
    tab === 'photos'
      ? photos.map((p) => photoCard(p))
      : tab === 'videos'
        ? videos.map((v) => videoCard(v))
        : mergeMedia(photos, videos).map((m) => (m.kind === 'photo' ? photoCard(m.row) : videoCard(m.row)));

  return (
    <div className="admin-page">
      <div className="admin-title-row">
        <h1>Galeria</h1>
        <button type="button" className="admin-add-btn" onClick={openAdd} aria-label="Shto foto ose video" title="Shto foto ose video" disabled={loading}>
          <Plus size={22} aria-hidden="true" />
        </button>
      </div>
      {msg && !editorOpen && (
        <p className={msgError ? 'admin-error' : 'admin-msg'} role="status">
          {msg}
        </p>
      )}

      {loading ? (
        <p className="admin-lead">Duke u ngarkuar galeria…</p>
      ) : (
        <>
          <div className="admin-tabs">
            <button type="button" className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>
              Të gjitha ({photos.length + videos.length})
            </button>
            <button type="button" className={tab === 'photos' ? 'active' : ''} onClick={() => setTab('photos')}>
              Foto ({photos.length})
            </button>
            <button type="button" className={tab === 'videos' ? 'active' : ''} onClick={() => setTab('videos')}>
              Video ({videos.length})
            </button>
          </div>

          <p className="admin-hint gal-order-note">Më të rejat lart: e njëjta renditje si në faqen publike.</p>
          <div className="gal-grid">
            {shown.length === 0 && <p className="admin-hint">Nuk ka media ende. Shtypni + për të shtuar.</p>}
            {shown}
          </div>
        </>
      )}

      {adding && (
        <MediaEditor
          ariaLabel={adding.type === 'photo' ? 'Shto foto' : 'Shto video'}
          title={adding.type === 'photo' ? 'Shto foto' : 'Shto video'}
          ratio={
            adding.type === 'photo'
              ? pending
                ? FORMATS[pending.format].aspect
                : DEFAULT_RATIO.photo
              : (addVideoUrl && natural[addVideoUrl]) || DEFAULT_RATIO.video
          }
          onSubmit={saveAdd}
          onBackdrop={(e) => closeOnBackdrop(e, closeAdd)}
          media={
            adding.type === 'photo' ? (
              pending ? (
                <>
                  <CropPreview file={pending.file} format={pending.format} crop={pending.crop} />
                  <span className="gal-media-chip">Fotoja e re · {FORMATS[pending.format].label}</span>
                </>
              ) : (
                <div className="gal-media-empty">
                  <ImageIcon size={40} aria-hidden="true" />
                  <label className="btn btn-outline">
                    Zgjidh foton
                    <input type="file" accept="image/*" hidden onChange={pickPhoto} disabled={busy} />
                  </label>
                </div>
              )
            ) : addVideoUrl ? (
              <video
                src={addVideoUrl}
                controls
                muted
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => noteRatio(addVideoUrl, e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
              />
            ) : (
              <div className="gal-media-empty">
                <Film size={40} aria-hidden="true" />
                <span>Zgjidhni videon në të djathtë / poshtë.</span>
              </div>
            )
          }
          side={
            <>
              <div className="admin-tabs gal-add-type" role="group" aria-label="Lloji">
                <button
                  type="button"
                  className={adding.type === 'photo' ? 'active' : ''}
                  disabled={busy}
                  onClick={() => {
                    setPending(null);
                    setAdding({ ...blankAdd('photo'), category: adding.category });
                  }}
                >
                  <ImageIcon size={15} aria-hidden="true" /> Foto
                </button>
                <button
                  type="button"
                  className={adding.type === 'video' ? 'active' : ''}
                  disabled={busy}
                  onClick={() => {
                    setPending(null);
                    setAdding({ ...blankAdd('video'), category: adding.category });
                  }}
                >
                  <Film size={15} aria-hidden="true" /> Video
                </button>
              </div>

              {adding.type === 'photo' ? (
                <>
                  <section className="gal-side-block">
                    <h3>Fotoja</h3>
                    {pending ? (
                      <>
                        <p className="gal-side-meta">
                          <span className="gal-badge static">{FORMATS[pending.format].label}</span>
                          {pending.file.name}
                        </p>
                        <div className="gal-inline-actions">
                          <button type="button" className="btn btn-outline" onClick={() => setRawPhoto(pending.file)} disabled={busy}>
                            Ndrysho pjesën
                          </button>
                          <label className="btn btn-outline">
                            Zgjidh një foto tjetër
                            <input type="file" accept="image/*" hidden onChange={pickPhoto} disabled={busy} />
                          </label>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="admin-hint">Zgjidhni foton, pastaj formatin (Portret 4:5 ose Horizontale 4:3) dhe pjesën që shfaqet.</p>
                        <label className="btn btn-outline gal-replace-btn">
                          Zgjidh foton
                          <input type="file" accept="image/*" hidden onChange={pickPhoto} disabled={busy} />
                        </label>
                      </>
                    )}
                  </section>
                  <section className="gal-side-block">
                    <h3>Të dhënat</h3>
                    {categorySelect(adding.category, (category) => setAdding({ ...adding, category }))}
                    <label>
                      Përshkrimi (AL)
                      <textarea rows={3} value={adding.alt} onChange={(e) => setAdding({ ...adding, alt: e.target.value })} />
                    </label>
                    <label>
                      Përshkrimi (EN)
                      <textarea rows={3} value={adding.alt_en} onChange={(e) => setAdding({ ...adding, alt_en: e.target.value })} />
                    </label>
                  </section>
                </>
              ) : (
                <>
                  <section className="gal-side-block">
                    <h3>Videoja</h3>
                    {adding.video && (
                      <p className="gal-side-meta">
                        <span className="gal-badge static gal-badge--video">{videoShape(addVideoUrl && natural[addVideoUrl])}</span>
                        {adding.video.name} · {(adding.video.size / 1048576).toFixed(1)} MB
                      </p>
                    )}
                    <label>
                      Video (MP4, WebM, MOV, deri në 150 MB)
                      <input type="file" accept="video/*" onChange={pickVideo} disabled={busy} />
                    </label>
                    <label>
                      Posteri (opsional)
                      <input type="file" accept="image/*" onChange={(e) => setAdding({ ...adding, poster: e.target.files?.[0] || null })} disabled={busy} />
                    </label>
                  </section>
                  <section className="gal-side-block">
                    <h3>Të dhënat</h3>
                    {categorySelect(adding.category, (category) => setAdding({ ...adding, category }))}
                    <label>
                      Titulli (AL)
                      <input value={adding.title} onChange={(e) => setAdding({ ...adding, title: e.target.value })} />
                    </label>
                    <label>
                      Titulli (EN)
                      <input value={adding.title_en} onChange={(e) => setAdding({ ...adding, title_en: e.target.value })} />
                    </label>
                  </section>
                </>
              )}
              {msg && msgError && <p className="admin-error">{msg}</p>}
            </>
          }
          actions={
            <>
              <button type="submit" className="btn btn-primary" disabled={busy || (adding.type === 'photo' ? !pending : !adding.video)}>
                {uploadPct !== null ? `${videoStatusText.sq.uploading} ${Math.round(uploadPct * 100)}%` : busy ? 'Duke u ruajtur…' : 'Ruaj'}
              </button>
              <button type="button" className="btn btn-outline" onClick={closeAdd} disabled={busy}>
                Anulo
              </button>
            </>
          }
        />
      )}

      {editPhoto && editPhotoOriginal && (
        <MediaEditor
          ariaLabel="Po ndryshoni këtë foto"
          title="Po ndryshoni këtë foto"
          ratio={
            replacement
              ? FORMATS[replacement.format].aspect
              : ORIENTATION_RATIO[editPhotoOriginal.orientation] || natural[previewSrc(editPhotoOriginal)] || DEFAULT_RATIO.photo
          }
          onSubmit={savePhoto}
          onBackdrop={(e) => closeOnBackdrop(e, closePhotoEditor)}
          media={
            replacement ? (
              <>
                <CropPreview file={replacement.file} format={replacement.format} crop={replacement.crop} />
                <span className="gal-media-chip">Fotoja e re · ende e paruajtur</span>
              </>
            ) : (
              <img
                src={mediaUrl(previewSrc(editPhotoOriginal))}
                alt={editPhotoOriginal.alt || ''}
                onLoad={(e) => noteRatio(previewSrc(editPhotoOriginal), e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
              />
            )
          }
          side={
            <>
              <section className="gal-side-block">
                <h3>
                  <ImageIcon size={16} aria-hidden="true" /> Fotoja
                </h3>
                <p className="gal-side-meta">
                  <span className="gal-badge static">{ORIENTATION_LABEL[editPhotoOriginal.orientation] || 'Foto e vjetër'}</span>
                  {editPhotoOriginal.created_at ? formatDate(editPhotoOriginal.created_at) : ''}
                </p>
                {replacement ? (
                  <>
                    <div className="gal-side-current">
                      <img src={mediaUrl(editPhotoOriginal.thumb || previewSrc(editPhotoOriginal))} alt="" />
                      <span>Fotoja aktuale: zëvendësohet vetëm kur shtypni «Ruaj».</span>
                    </div>
                    <p className="admin-hint">Formati i ri: {FORMATS[replacement.format].label}.</p>
                    <div className="gal-inline-actions">
                      <button type="button" className="btn btn-outline" onClick={() => setReplaceRaw(replacement.file)} disabled={busy}>
                        Ndrysho pjesën
                      </button>
                      <button type="button" className="btn btn-outline" onClick={() => setReplacement(null)} disabled={busy}>
                        Mbaj foton aktuale
                      </button>
                    </div>
                  </>
                ) : (
                  <label className="btn btn-outline gal-replace-btn">
                    Zëvendëso foton
                    <input type="file" accept="image/*" onChange={pickReplacement} hidden disabled={busy} />
                  </label>
                )}
              </section>

              <section className="gal-side-block">
                <h3>Të dhënat</h3>
                {categorySelect(editPhoto.category, (category) => setEditPhoto({ ...editPhoto, category }))}
                <label>
                  Përshkrimi (AL)
                  <textarea rows={3} value={editPhoto.alt || ''} onChange={(e) => setEditPhoto({ ...editPhoto, alt: e.target.value })} />
                </label>
                <label>
                  Përshkrimi (EN)
                  <textarea rows={3} value={editPhoto.alt_en || ''} onChange={(e) => setEditPhoto({ ...editPhoto, alt_en: e.target.value })} />
                </label>
              </section>
              {msg && msgError && <p className="admin-error">{msg}</p>}
            </>
          }
          actions={
            <>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Duke u ruajtur…' : 'Ruaj'}
              </button>
              <button type="button" className="btn btn-outline" onClick={closePhotoEditor} disabled={busy}>
                Anulo
              </button>
            </>
          }
        />
      )}

      {editVideo && editVideoOriginal && (
        <MediaEditor
          ariaLabel="Po ndryshoni këtë video"
          title="Po ndryshoni këtë video"
          ratio={natural[editVideoOriginal.src] || DEFAULT_RATIO.video}
          onSubmit={saveVideo}
          onBackdrop={(e) => closeOnBackdrop(e, closeVideoEditor)}
          media={
            // Never autoplays while editing; muted, controls on demand. Only the size is read up front.
            <video
              src={mediaUrl(editVideoOriginal.src)}
              poster={editVideoOriginal.thumb ? mediaUrl(editVideoOriginal.thumb) : undefined}
              controls
              muted
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) => noteRatio(editVideoOriginal.src, e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
            />
          }
          side={
            <>
              <section className="gal-side-block">
                <h3>
                  <Film size={16} aria-hidden="true" /> Videoja
                </h3>
                <p className="gal-side-meta">
                  <span className="gal-badge static gal-badge--video">{videoShape(natural[editVideoOriginal.src])}</span>
                  {editVideoOriginal.created_at ? formatDate(editVideoOriginal.created_at) : ''}
                </p>
                <label className="btn btn-outline gal-replace-btn">
                  {newPoster ? `Posteri i ri: ${newPoster.name}` : 'Ndrysho posterin'}
                  <input type="file" accept="image/*" hidden onChange={(e) => setNewPoster(e.target.files?.[0] || null)} disabled={busy} />
                </label>
                <p className="admin-hint">Videoja vetë nuk mund të zëvendësohet këtu; për një video tjetër, ngarkoni të renë dhe fshijeni këtë.</p>
              </section>
              <section className="gal-side-block">
                <h3>Të dhënat</h3>
                {categorySelect(editVideo.category, (category) => setEditVideo({ ...editVideo, category }))}
                <label>
                  Titulli (AL)
                  <input value={editVideo.title || ''} onChange={(e) => setEditVideo({ ...editVideo, title: e.target.value })} />
                </label>
                <label>
                  Titulli (EN)
                  <input value={editVideo.title_en || ''} onChange={(e) => setEditVideo({ ...editVideo, title_en: e.target.value })} />
                </label>
              </section>
              {msg && msgError && <p className="admin-error">{msg}</p>}
            </>
          }
          actions={
            <>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Duke u ruajtur…' : 'Ruaj'}
              </button>
              <button type="button" className="btn btn-outline" onClick={closeVideoEditor} disabled={busy}>
                Anulo
              </button>
            </>
          }
        />
      )}

      {rawPhoto && (
        <ImageCropper
          file={rawPhoto}
          onCancel={() => setRawPhoto(null)}
          onDone={({ format, crop }) => {
            setPending({ file: rawPhoto, format, crop });
            setRawPhoto(null);
          }}
        />
      )}

      {replaceRaw && (
        <ImageCropper
          file={replaceRaw}
          onCancel={() => setReplaceRaw(null)}
          onDone={({ format, crop }) => {
            setReplacement({ file: replaceRaw, format, crop });
            setReplaceRaw(null);
          }}
        />
      )}
    </div>
  );
}
