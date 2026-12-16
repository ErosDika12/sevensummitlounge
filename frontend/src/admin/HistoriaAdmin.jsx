import { useEffect, useRef, useState } from 'react';
import { adminFetch, adminUpload } from '../api';
import { mediaUrl } from '../media';
import Timeline from '../components/Timeline';
import ImageCropper from './ImageCropper';
import CropPreview from './CropPreview';
import { useSettingsForm } from './useSettingsForm';

// Rreth nesh: (A) the restaurant's story, saved on its own; (B) the timeline. Each milestone has a
// date or year, a landscape photo (from the Gallery, or uploaded and cropped to 4:3), AL/EN title and text,
// and a status: Draft (never public) or Published. Every change to the timeline (save, delete,
// reorder) is stored at once; the editor works on a copy, so Anulo discards everything.
// Nothing here deletes a Gallery or Menu photo; uploaded timeline photos that end up unused are
// cleaned up by the server after a day.
const STORY_KEYS = ['about_text_sq', 'about_text_en'];
const newId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const blank = () => ({
  id: newId(), date: '', image: '', thumb: '', focus_x: 50, focus_y: 50,
  title_sq: '', title_en: '', text_sq: '', text_en: '', published: false
});

function readTimeline(value) {
  try {
    const list = JSON.parse(value || '[]');
    return Array.isArray(list) ? list.map((m) => ({ ...blank(), ...m, id: m.id || newId(), published: m.published === true })) : [];
  } catch {
    return [];
  }
}

function photoUrls(row) {
  let v = {};
  try {
    v = row.variants ? JSON.parse(row.variants) : {};
  } catch {
    v = {};
  }
  return { value: v.medium || row.image, thumb: v.small || row.thumb || row.image };
}

/** What is missing before a milestone may be published (date/year, photo, Albanian title). */
function missingForPublish(m, hasPendingPhoto) {
  const out = [];
  if (!String(m.date || '').trim()) out.push('data ose viti');
  if (!m.image && !hasPendingPhoto) out.push('fotoja');
  if (!String(m.title_sq || '').trim()) out.push('titulli në shqip');
  return out;
}

/** First four-digit year in the date text (for "Rendit sipas vitit"); none → keeps its place at the end. */
const yearOf = (m) => Number((/\b(1[89]\d\d|20\d\d|21\d\d)\b/.exec(m.date || '') || [])[1]) || Infinity;

function Thumb({ m, className = 'tl-admin-thumb' }) {
  return (
    <span className={className}>
      {m.thumb || m.image ? (
        <img src={mediaUrl(m.thumb || m.image)} alt="" style={{ objectPosition: `${m.focus_x ?? 50}% ${m.focus_y ?? 50}%` }} />
      ) : (
        <span className="tl-admin-thumb-empty">Pa foto</span>
      )}
    </span>
  );
}

function StoryForm() {
  const { data, set, save, saving, loaded, msg } = useSettingsForm(STORY_KEYS, 'historia');
  const ok = msg.startsWith('Ruajtur');
  return (
    <form className="admin-form" onSubmit={save}>
      <h2>Historia (teksti)</h2>
      {msg && <p className={ok ? 'admin-msg' : 'admin-error'}>{msg}</p>}
      <label>
        Shqip
        <textarea rows={10} value={data.about_text_sq || ''} onChange={(e) => set('about_text_sq', e.target.value)} />
      </label>
      <label>
        English
        <textarea rows={10} value={data.about_text_en || ''} onChange={(e) => set('about_text_en', e.target.value)} />
      </label>
      <button type="submit" className="admin-primary-btn" disabled={saving || !loaded}>
        {saving ? 'Duke u ruajtur…' : 'Ruaj tekstin'}
      </button>
    </form>
  );
}

function MilestoneEditor({ initial, isNew, photos, busy, onSave, onCancel }) {
  const [m, setM] = useState(initial);
  const [pending, setPending] = useState(null); // { file, crop }: uploaded only on save
  const [raw, setRaw] = useState(null); // file being cropped
  const [picking, setPicking] = useState(false);
  const set = (k, v) => setM((x) => ({ ...x, [k]: v }));
  const missing = missingForPublish(m, Boolean(pending));
  const ref = useRef(null);
  useEffect(() => {
    // Braces matter: scrollIntoView() returns a Promise in newer browsers, which React would call as cleanup.
    ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, []);

  return (
    <section ref={ref} className="admin-form tl-editor" aria-label={isNew ? 'Ngjarje e re' : 'Ndrysho ngjarjen'}>
      <h3>{isNew ? 'Ngjarje e re' : `Ndrysho: ${initial.date || initial.title_sq || 'ngjarjen'}`}</h3>
      <div className="tl-editor-grid">
        <div className="tl-editor-photo">
          <span className="tl-editor-frame">
            {pending ? (
              <CropPreview file={pending.file} format="landscape" crop={pending.crop} />
            ) : m.image ? (
              <img src={mediaUrl(m.image)} alt="" style={{ objectPosition: `${m.focus_x}% ${m.focus_y}%` }} />
            ) : (
              <span className="tl-admin-thumb-empty">Pa foto</span>
            )}
          </span>
          <p className="admin-hint">
            {pending ? 'Foto e re (ruhet kur shtypni Ruaj).' : m.image ? 'Fotoja aktuale, në kornizën horizontale 16:9 të faqes.' : 'Zgjidhni ose ngarkoni një foto.'}
          </p>
          <div className="ballina-actions">
            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setPicking((p) => !p)}>
              {picking ? 'Mbyll Galerinë' : 'Zgjidh nga Galeria'}
            </button>
            <label className="btn btn-outline tl-upload">
              Ngarko foto të re
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) setRaw(f);
                }}
              />
            </label>
            {(m.image || pending) && (
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => {
                  setPending(null);
                  setM((x) => ({ ...x, image: '', thumb: '' }));
                }}
              >
                Hiq foton
              </button>
            )}
          </div>
          {m.image && !pending && (
            <div className="tl-focus">
              <label>
                Pozicioni horizontal ({m.focus_x}%)
                <input type="range" min="0" max="100" value={m.focus_x} onChange={(e) => set('focus_x', Number(e.target.value))} />
              </label>
              <label>
                Pozicioni vertikal ({m.focus_y}%)
                <input type="range" min="0" max="100" value={m.focus_y} onChange={(e) => set('focus_y', Number(e.target.value))} />
              </label>
              <p className="admin-hint">Vetëm për shfaqje: skedari origjinal nuk ndryshon.</p>
            </div>
          )}
        </div>

        <div className="tl-editor-fields">
          <label>
            Data ose viti *
            <input value={m.date} maxLength={40} placeholder="p.sh. 2019 ose Maj 2019" onChange={(e) => set('date', e.target.value)} />
          </label>
          <p className="admin-hint">Mjafton viti, nëse dita dhe muaji nuk dihen. E njëjta datë shfaqet në të dyja gjuhët.</p>
          <label>
            Titulli (AL) *
            <input value={m.title_sq} maxLength={120} onChange={(e) => set('title_sq', e.target.value)} />
          </label>
          <label>
            Titulli (EN)
            <input value={m.title_en} maxLength={120} onChange={(e) => set('title_en', e.target.value)} />
          </label>
          <label>
            Përshkrimi (AL)
            <textarea rows={3} value={m.text_sq} maxLength={1200} onChange={(e) => set('text_sq', e.target.value)} />
          </label>
          <label>
            Përshkrimi (EN)
            <textarea rows={3} value={m.text_en} maxLength={1200} onChange={(e) => set('text_en', e.target.value)} />
          </label>
        </div>
      </div>

      {picking && (
        <div className="story-picker tl-picker" role="radiogroup" aria-label="Foto nga Galeria">
          {photos.map((row) => {
            const { value, thumb } = photoUrls(row);
            const active = m.image === value;
            return (
              <button
                key={row.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={active ? 'active' : ''}
                title={row.alt || ''}
                onClick={() => {
                  setPending(null);
                  setM((x) => ({ ...x, image: value, thumb, focus_x: 50, focus_y: 50 }));
                  setPicking(false);
                }}
              >
                <img src={mediaUrl(thumb)} alt={row.alt || ''} loading="lazy" />
              </button>
            );
          })}
        </div>
      )}

      {missing.length > 0 && <p className="admin-hint">Për ta publikuar mungon: {missing.join(', ')}. Mund ta ruani si draft.</p>}
      <div className="ballina-actions">
        <button type="button" className="admin-primary-btn" disabled={busy || missing.length > 0} onClick={() => onSave({ ...m, published: true }, pending)}>
          {busy ? 'Duke u ruajtur…' : 'Publiko'}
        </button>
        <button
          type="button"
          className="btn btn-outline"
          disabled={busy || !(m.date.trim() || m.title_sq.trim() || m.image || pending)}
          onClick={() => onSave({ ...m, published: false }, pending)}
        >
          Ruaj si draft
        </button>
        <button type="button" className="btn btn-outline" disabled={busy} onClick={onCancel}>
          Anulo
        </button>
      </div>

      {raw && (
        <ImageCropper
          file={raw}
          formats={['landscape']}
          onCancel={() => setRaw(null)}
          onDone={({ crop }) => {
            setPending({ file: raw, crop });
            setRaw(null);
          }}
        />
      )}
    </section>
  );
}

function TimelineManager() {
  const [list, setList] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [editing, setEditing] = useState(null); // { index | null, initial }
  const [confirmDel, setConfirmDel] = useState(null); // index
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: '', ok: true });
  const [pv, setPv] = useState({ lang: 'sq', drafts: false, phone: false });

  useEffect(() => {
    adminFetch('/settings')
      .then((s) => setList(readTimeline(s.about_timeline)))
      .catch((e) => setMsg({ text: e.message, ok: false }));
    adminFetch('/gallery').then(setPhotos).catch(() => setPhotos([]));
  }, []);

  async function persist(next, okText) {
    setBusy(true);
    setMsg({ text: '', ok: true });
    try {
      await adminFetch('/settings?section=historia', { method: 'PUT', body: { about_timeline: next.length ? JSON.stringify(next) : '' } });
      setList(next);
      setMsg({ text: okText, ok: true });
      return true;
    } catch (err) {
      setMsg({ text: err.message, ok: false });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveMilestone(m, pending) {
    let entry = { ...m, date: m.date.trim(), title_sq: m.title_sq.trim(), title_en: m.title_en.trim() };
    if (pending) {
      setBusy(true);
      try {
        const fd = new FormData();
        fd.append('image', pending.file);
        fd.append('crop', JSON.stringify(pending.crop));
        const r = await adminUpload('/timeline/photo', fd);
        entry = { ...entry, image: r.image, thumb: r.thumb, focus_x: 50, focus_y: 50 };
      } catch (err) {
        setBusy(false);
        setMsg({ text: err.message, ok: false });
        return;
      }
    }
    const next = editing.index == null ? [...list, entry] : list.map((x, i) => (i === editing.index ? entry : x));
    if (await persist(next, entry.published ? 'Ngjarja u publikua. Shfaqet në faqen Rreth nesh.' : 'U ruajt si draft (nuk shfaqet në faqe).')) setEditing(null);
  }

  if (!list) return <p className="admin-hint">Duke u ngarkuar…</p>;
  const published = list.filter((m) => m.published);
  const move = (i, d) => {
    const next = [...list];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    persist(next, 'Renditja u ruajt.');
  };
  const sortByYear = () => {
    const next = list.map((m, i) => ({ m, i })).sort((a, b) => yearOf(a.m) - yearOf(b.m) || a.i - b.i).map((x) => x.m);
    persist(next, 'U renditën sipas vitit.');
  };
  const previewItems = (pv.drafts ? list : published).map((m) => ({
    id: m.id,
    date: m.date || 'Pa datë',
    image: m.image,
    focus_x: m.focus_x,
    focus_y: m.focus_y,
    title: (pv.lang === 'en' ? m.title_en : m.title_sq) || m.title_sq,
    text: (pv.lang === 'en' ? m.text_en : m.text_sq) || m.text_sq
  }));
  const del = confirmDel != null ? list[confirmDel] : null;

  return (
    <section className="admin-form tl-manager" aria-labelledby="tl-title">
      <h2 id="tl-title">Vija kohore (Rrugëtimi ynë)</h2>
      <p className={published.length ? 'admin-hint' : 'admin-error'}>
        {published.length
          ? `${published.length} ngjarje të publikuara${list.length > published.length ? `, ${list.length - published.length} draft` : ''}. Vetëm të publikuarat shfaqen në faqe.`
          : `Asnjë ngjarje e publikuar${list.length ? ` (${list.length} draft)` : ''}: vija kohore NUK shfaqet në faqen publike. Faqja tregon vetëm historinë.`}
      </p>
      {msg.text && <p className={msg.ok ? 'admin-msg' : 'admin-error'}>{msg.text}</p>}

      <div className="ballina-actions">
        <button type="button" className="admin-primary-btn tl-add" disabled={busy || Boolean(editing) || list.length >= 40} onClick={() => setEditing({ index: null, initial: blank() })}>
          + Shto ngjarje
        </button>
        {list.length > 1 && (
          <button type="button" className="btn btn-outline" disabled={busy || Boolean(editing)} onClick={sortByYear}>
            Rendit sipas vitit
          </button>
        )}
      </div>

      {editing && (
        <MilestoneEditor
          key={editing.initial.id}
          initial={editing.initial}
          isNew={editing.index == null}
          photos={photos}
          busy={busy}
          onSave={saveMilestone}
          onCancel={() => setEditing(null)}
        />
      )}

      {list.length === 0 && !editing && <p className="admin-hint">Ende nuk ka asnjë ngjarje. Shtoni ngjarje të vërteta (data, foto, titull).</p>}
      <ol className="tl-admin-list">
        {list.map((m, i) => (
          <li key={m.id} className="tl-admin-row">
            <Thumb m={m} />
            <div className="tl-admin-info">
              <strong>{m.date || 'Pa datë'}</strong>
              <span>{m.title_sq || <em>pa titull</em>}</span>
              <span className={`tl-status ${m.published ? 'is-published' : 'is-draft'}`}>{m.published ? 'Publikuar' : 'Draft'}</span>
            </div>
            <div className="tl-admin-actions">
              <button type="button" className="btn btn-outline" disabled={busy || i === 0 || Boolean(editing)} onClick={() => move(i, -1)} aria-label={`Lart: ${m.date || m.title_sq}`}>
                ↑
              </button>
              <button type="button" className="btn btn-outline" disabled={busy || i === list.length - 1 || Boolean(editing)} onClick={() => move(i, 1)} aria-label={`Poshtë: ${m.date || m.title_sq}`}>
                ↓
              </button>
              <button type="button" className="btn btn-outline" disabled={busy || Boolean(editing)} onClick={() => setEditing({ index: i, initial: { ...m } })}>
                Ndrysho
              </button>
              <button type="button" className="danger admin-inline-danger" disabled={busy || Boolean(editing)} onClick={() => setConfirmDel(i)}>
                Fshi
              </button>
            </div>
          </li>
        ))}
      </ol>

      {del && (
        <div className="menu-photo-confirm tl-confirm" role="alertdialog" aria-label="Konfirmo fshirjen">
          <Thumb m={del} />
          <div>
            <p>
              <strong>Fshini këtë ngjarje?</strong> {del.date || 'Pa datë'} · {del.title_sq || 'pa titull'}
            </p>
            <p className="admin-hint">Fshihet vetëm ngjarja. Fotoja në Galeri ose Meny nuk preket.</p>
            <div className="ballina-actions">
              <button
                type="button"
                className="danger admin-inline-danger"
                disabled={busy}
                onClick={async () => {
                  if (await persist(list.filter((_, j) => j !== confirmDel), 'Ngjarja u fshi.')) setConfirmDel(null);
                }}
              >
                Po, fshije
              </button>
              <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setConfirmDel(null)}>
                Anulo
              </button>
            </div>
          </div>
        </div>
      )}

      <h3>Parapamja</h3>
      <div className="ballina-actions">
        <button type="button" className={`btn ${pv.lang === 'sq' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPv((p) => ({ ...p, lang: 'sq' }))}>Shqip</button>
        <button type="button" className={`btn ${pv.lang === 'en' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPv((p) => ({ ...p, lang: 'en' }))}>English</button>
        <button type="button" className={`btn ${!pv.phone ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPv((p) => ({ ...p, phone: false }))}>Desktop</button>
        <button type="button" className={`btn ${pv.phone ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPv((p) => ({ ...p, phone: true }))}>Telefon</button>
        <label className="tl-preview-drafts">
          <input type="checkbox" checked={pv.drafts} onChange={(e) => setPv((p) => ({ ...p, drafts: e.target.checked }))} /> Përfshi draftet
        </label>
      </div>
      {previewItems.length ? (
        <div className={`tl-preview${pv.phone ? ' is-phone' : ''}`}>
          <Timeline items={previewItems} ariaLabel={pv.lang === 'en' ? 'Our journey' : 'Rrugëtimi ynë'} narrow={pv.phone} />
        </div>
      ) : (
        <p className="admin-hint">Nuk ka asgjë për parapamje{pv.drafts ? '' : ' (asnjë ngjarje e publikuar)'}: vizitorët shohin vetëm historinë.</p>
      )}
    </section>
  );
}

export default function HistoriaAdmin() {
  return (
    <div className="admin-page">
      <h1>Rreth nesh</h1>
      <p className="admin-lead">Historia e restorantit dhe vija kohore. Ndani paragrafët me një rresht bosh.</p>
      <StoryForm />
      <TimelineManager />
    </div>
  );
}
