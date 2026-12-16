import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { adminFetch, adminUpload } from '../api';
import { formatPrice, mediaUrl } from '../media';
import MediaPlaceholder from '../components/MediaPlaceholder';

/** Item photo variants as an object ({ small, medium, large }) or null, whatever form they arrive in. */
function parseVariants(v) {
  if (!v) return null;
  if (typeof v === 'object') return v;
  try {
    const o = JSON.parse(v);
    return o && typeof o === 'object' ? o : null;
  } catch {
    return null;
  }
}

// Small derivative of an item photo for list thumbnails (variants arrive as JSON text).
function smallPhoto(item) {
  try {
    const v = typeof item.variants === 'string' ? JSON.parse(item.variants) : item.variants;
    return v?.small || item.image;
  } catch {
    return item.image;
  }
}
import ImageCropper, { FORMATS } from './ImageCropper';
import CropPreview from './CropPreview';

const blankCategory = () => ({ name: '', name_en: '', type: 'food', note: '', note_en: '' });

const blankItem = (categoryId) => ({
  category_id: categoryId,
  name: '',
  name_en: '',
  description: '',
  description_en: '',
  price: '',
  image: '',
  available: 1,
  sort: 0
});

export default function MenuAdmin() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [catId, setCatId] = useState(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(null);
  const [newCat, setNewCat] = useState(null);
  const [saving, setSaving] = useState(false);
  const [rawImage, setRawImage] = useState(null);
  // Chosen crop waiting for the single «Ruaj» button: { itemId, file, format, crop }.
  const [pendingImage, setPendingImage] = useState(null);
  // "Hiq foton" confirmation for the open item.
  const [confirmRemove, setConfirmRemove] = useState(false);
  // "Zhvendos": move chosen items of this category to another category of the same type.
  const [move, setMove] = useState(null); // null = closed, otherwise { ids: Set, target: '' }
  const [loading, setLoading] = useState(true);
  const formRef = useRef(null);
  // Every editor that opens or closes starts a new "editing session". A save or photo upload that
  // finishes later only touches the editor state if its session is still the current one, so a late
  // response can never reopen, refill or switch back to an item the Admin has already left.
  const editSessionRef = useRef(0);
  // Blocks a second request while one is running (a double click arrives before `saving` re-renders).
  const busyRef = useRef(false);
  const [searchParams, setSearchParams] = useSearchParams();

  // "New item", "New category" and "Edit category" open as their own page (?view=...), so the browser Back button works.
  const view = searchParams.get('view');
  const fullPage = view === 'new-item' || view === 'new-category' || view === 'edit-category';

  useEffect(() => {
    if (view === 'new-item') {
      setNewCat(null);
      setForm((f) => (f && !f.id ? { ...f, category_id: f.category_id ?? catId } : blankItem(catId)));
    } else if (view === 'new-category') {
      setForm(null);
      setNewCat((c) => c || blankCategory());
    } else if (view === 'edit-category') {
      setForm(null);
      setNewCat(null);
    } else {
      setNewCat(null);
      setForm((f) => (f && !f.id ? null : f));
    }
  }, [view, catId]);

  // Moving between the list, "new item" and the category pages (buttons or browser Back/Forward)
  // is a fresh start: no photo chosen or cropped for another item survives it.
  useEffect(() => {
    editSessionRef.current += 1;
    setPendingImage(null);
    setRawImage(null);
    if (fullPage) window.scrollTo({ top: 0 });
  }, [view]);

  // Only one form is open at a time; this key changes whenever a different form opens.
  const openFormKey = form ? `item-${form.id ?? 'new'}` : newCat ? 'new-cat' : null;

  useEffect(() => {
    if (openFormKey && !fullPage) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [openFormKey]);

  function showError(err) {
    if (err.message === 'LOGIN_REQUIRED') return;
    setMsg(err.message);
  }

  async function load() {
    const [cats, its] = await Promise.all([adminFetch('/categories'), adminFetch('/items')]);
    setCategories(cats);
    setItems(its);
    if (!catId && cats[0]) setCatId(cats[0].id);
    else if (catId && !cats.find((c) => c.id === catId) && cats[0]) setCatId(cats[0].id);
    return its;
  }

  useEffect(() => {
    setLoading(true);
    load()
      .catch(showError)
      .finally(() => setLoading(false));
  }, []);

  const catItems = items.filter((i) => i.category_id === catId);
  const activeCat = categories.find((c) => c.id === catId);
  const foodCategories = categories.filter((c) => c.type === 'food');
  const drinkCategories = categories.filter((c) => c.type === 'drinks');

  // Whenever the browsed category changes: by the selector or any other way: the editing session of
  // the previous category is over: every open editor and everything unsaved is dropped.
  const prevCatRef = useRef(null);
  useEffect(() => {
    if (prevCatRef.current !== null && prevCatRef.current !== catId) closeForms();
    prevCatRef.current = catId;
    // closeForms only calls state setters and bumps a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catId]);

  // "Ndrysho kategorinë" edits a copy: nothing typed reaches the list or the server before
  // «Ruaj kategorinë»; Anulo, Back or leaving the page simply drops the copy.
  const [catDraft, setCatDraft] = useState(null);
  useEffect(() => {
    setCatDraft(view === 'edit-category' && activeCat ? { ...activeCat } : null);
    // Re-copy only when the page or the category changes, not on every list refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, activeCat?.id]);

  async function saveCategory(e) {
    e.preventDefault();
    if (!catDraft || busyRef.current) return;
    busyRef.current = true;
    const draft = { ...catDraft };
    setMsg('');
    setSaving(true);
    try {
      await adminFetch(`/categories/${draft.id}`, { method: 'PUT', body: draft });
      setSearchParams({});
      await load();
      setMsg('Kategoria u ruajt.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  async function createCategory(e) {
    e.preventDefault();
    setMsg('');
    setSaving(true);
    try {
      await adminFetch('/categories', { method: 'POST', body: newCat });
      setNewCat(null);
      setSearchParams({});
      await load();
      setMsg('Kategoria u shtua.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeCategory(id) {
    if (!confirm('Fshini këtë kategori? Artikujt brenda saj do të fshihen.')) return;
    setMsg('');
    setSaving(true);
    try {
      await adminFetch(`/categories/${id}`, { method: 'DELETE' });
      setSearchParams({});
      await load();
      setMsg('Kategoria u fshi.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveItem(e) {
    e.preventDefault();
    if (!form || busyRef.current) return;
    busyRef.current = true;
    // The item and values exactly as submitted; nothing typed or switched afterwards can change them.
    const session = editSessionRef.current;
    const payload = { ...form, price: form.price ?? '', // empty = no price
      category_id: Number(form.category_id), available: form.available ? 1 : 0 };
    const isNew = !form.id;
    // A new photo chosen for this item is saved by the same «Ruaj» (no separate photo button).
    const photo = !isNew && pendingImage && pendingImage.itemId === form.id ? pendingImage : null;
    setMsg('');
    setSaving(true);
    try {
      if (isNew) {
        await adminFetch('/items', { method: 'POST', body: payload });
      } else {
        await adminFetch(`/items/${payload.id}`, { method: 'PUT', body: payload });
      }
      // Texts first, then the photo: the upload sets the new image and its sizes on the item.
      if (photo) {
        const fd = new FormData();
        fd.append('image', photo.file);
        fd.append('format', photo.format);
        fd.append('crop', JSON.stringify(photo.crop));
        await adminUpload(`/items/${payload.id}/image`, fd);
      }
      // Close the editor and show the item's (possibly new) category: only if the Admin is still
      // in this editing session; otherwise just refresh the list and report the result.
      if (editSessionRef.current === session) {
        closeForms();
        setCatId(payload.category_id);
        if (isNew) setSearchParams({});
      }
      await load();
      setMsg(isNew ? 'Artikulli u shtua me sukses.' : photo ? 'U ruajt, bashkë me foton e re.' : 'U ruajt. Shfaqet në Meny pas rifreskimit.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  async function removeItem(id) {
    if (!confirm('Fshini këtë artikull?')) return;
    setMsg('');
    setSaving(true);
    try {
      await adminFetch(`/items/${id}`, { method: 'DELETE' });
      if (form?.id === id) setForm(null);
      await load();
      setMsg('U fshi.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Moves the chosen items to another category of the same type (only their category changes).
  async function moveItems() {
    if (!move || !move.target || !move.ids.size || busyRef.current) return;
    const target = categories.find((c) => c.id === Number(move.target));
    const names = catItems.filter((i) => move.ids.has(i.id)).map((i) => i.name);
    if (!confirm(`Zhvendosni ${names.length} artikuj te «${target?.name}»?

${names.join(', ')}

Emrat, përshkrimet, fotot dhe çmimet e ruajtura nuk ndryshojnë.`)) return;
    busyRef.current = true;
    setSaving(true);
    setMsg('');
    try {
      const r = await adminFetch('/items/move', { method: 'POST', body: { ids: [...move.ids], category_id: Number(move.target) } });
      setMove(null);
      await load();
      setMsg(`U zhvendosën ${r.moved} artikuj te «${target?.name}».`);
    } catch (err) {
      showError(err);
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  // Closes every open editor AND drops all unsaved state, including a photo that was cropped
  // but not yet saved, so nothing from a previous item can be applied to the next one.
  // Removes only the photo of the item open in the editor (checked against its stored photo).
  async function removeItemImage() {
    if (!form?.id || busyRef.current) return;
    busyRef.current = true;
    const session = editSessionRef.current;
    const { id, image } = form;
    setSaving(true);
    setMsg('');
    try {
      await adminFetch(`/items/${id}/image?expect=${encodeURIComponent(image || '')}`, { method: 'DELETE' });
      if (editSessionRef.current === session) {
        setConfirmRemove(false);
        setForm((f) => (f && f.id === id ? { ...f, image: '', variants: null, orientation: null } : f));
      }
      await load();
      setMsg('Fotoja u hoq. Artikulli mbeti në Meny.');
    } catch (err) {
      showError(err);
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  function closeForms() {
    setConfirmRemove(false);
    setMove(null);
    editSessionRef.current += 1;
    setForm(null);
    setNewCat(null);
    setPendingImage(null);
    setRawImage(null);
  }

  // Main category selector: browsing another category. Not allowed while a save is running (its
  // result must be known first); otherwise the open editor and everything unsaved is discarded.
  function switchCategory(id) {
    if (busyRef.current) return;
    closeForms();
    setMsg('');
    setCatId(id);
  }

  // Escape closes the item editor like «Anulo» (not while saving, and not while the cropper is on top).
  const editorOpen = Boolean(form?.id) && !fullPage;
  useEffect(() => {
    if (!editorOpen || rawImage || saving) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') closeForms();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // closeForms only calls state setters, so it is safe to leave out of the dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorOpen, rawImage, saving]);

  function editItem(item) {
    closeForms();
    // variants arrive as JSON text: parse them, otherwise 'text'.small is String.prototype.small
    // (a function) and the photo thumbnails crash the editor.
    const price = item.price > 0 ? Number(item.price).toFixed(2).replace('.', ',') : '';
    setForm({ ...item, price, variants: parseVariants(item.variants), available: item.available ? 1 : 0 });
  }

  function openNewCategory() {
    closeForms();
    setMsg('');
    setSearchParams({ view: 'new-category' });
  }

  function openEditCategory() {
    closeForms();
    setMsg('');
    setSearchParams({ view: 'edit-category' });
  }

  function newItem() {
    closeForms();
    setMsg('');
    setSearchParams({ view: 'new-item' });
  }

  function backToMenu() {
    setSearchParams({});
  }

  const categoryOptions = (
    <>
      <optgroup label="USHQIM">
        {foodCategories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="PIJE">
        {drinkCategories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </optgroup>
    </>
  );

  // Fields shared by the "new item" page and the "edit item" panel.
  const itemFields = form ? (
    <>
      <label>
        Kategoria
        <select
          value={form.category_id || ''}
          onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
          required
        >
          {categoryOptions}
        </select>
      </label>
      <label>
        Emri (AL)
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      </label>
      <label>
        Emri (EN)
        <input value={form.name_en || ''} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
      </label>
      <label>
        Përshkrimi (AL)
        <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
      </label>
      <label>
        Përshkrimi (EN)
        <textarea value={form.description_en || ''} onChange={(e) => setForm({ ...form, description_en: e.target.value })} rows={2} />
      </label>
      <label>
        Çmimi në EUR (opsional)
        <input
          inputMode="decimal"
          value={form.price ?? ''}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          placeholder="p.sh. 3,50"
        />
        <small className="admin-hint">Bosh = faqja nuk shfaq çmim për këtë artikull.</small>
      </label>
      <label>
        Renditja
        <input type="number" value={form.sort ?? 0} onChange={(e) => setForm({ ...form, sort: Number(e.target.value) })} />
      </label>
      <label className="admin-check">
        <input type="checkbox" checked={!!form.available} onChange={(e) => setForm({ ...form, available: e.target.checked ? 1 : 0 })} />
        Në dispozicion
      </label>
    </>
  ) : null;

  return (
    <div className="admin-page">
      <div className="admin-title-row">
        <h1>Menyja</h1>
        {!fullPage && (
          <button type="button" className="admin-add-btn" onClick={newItem} disabled={saving} aria-label="Shto artikull të ri" title="Shto artikull të ri">
            <Plus size={22} aria-hidden="true" />
          </button>
        )}
      </div>
      {msg && !msg.includes('LOGIN') && (
        <p className={msg.includes('Gabim') || msg.includes('error') ? 'admin-error' : 'admin-msg'}>{msg}</p>
      )}

      {loading ? (
        <p className="admin-lead">Duke u ngarkuar menyja…</p>
      ) : (
        <>
      {fullPage && (
        <button type="button" className="btn btn-outline" onClick={backToMenu}>
          ← Kthehu te menyja
        </button>
      )}

      {!fullPage && (
      <div className="admin-row">
        <label>
          Kategoria
          {/* Browsing selector (not the item's own category field): discards any half-edited item. */}
          <select
            value={catId || ''}
            disabled={saving}
            aria-busy={saving || undefined}
            title={saving ? 'Prisni sa të përfundojë ruajtja.' : undefined}
            onChange={(e) => switchCategory(Number(e.target.value))}
          >
            {categoryOptions}
          </select>
        </label>
        <button type="button" className="btn btn-outline" onClick={openNewCategory} disabled={saving}>
          + Kategori e re
        </button>
        {activeCat && (
          <button type="button" className="btn btn-outline" onClick={openEditCategory} disabled={saving}>
            Ndrysho kategorinë
          </button>
        )}
      </div>
      )}

      {view === 'new-category' && newCat && (
        <form ref={formRef} className="admin-form" onSubmit={createCategory}>
          <h2>Kategori e re</h2>
          <label>
            Emri (AL)
            <input value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} required />
          </label>
          <label>
            Emri (EN)
            <input value={newCat.name_en} onChange={(e) => setNewCat({ ...newCat, name_en: e.target.value })} />
          </label>
          <label>
            Lloji
            <select value={newCat.type} onChange={(e) => setNewCat({ ...newCat, type: e.target.value })}>
              <option value="food">Ushqim</option>
              <option value="drinks">Pije</option>
            </select>
          </label>
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              Shto
            </button>
            <button type="button" className="btn btn-outline" onClick={backToMenu}>
              Anulo
            </button>
          </div>
        </form>
      )}

      {view === 'edit-category' && activeCat && catDraft && (
        <form ref={formRef} className="admin-form" onSubmit={saveCategory}>
          <h2>Kategoria: {activeCat.name}</h2>
          <label>
            Emri (AL)
            <input value={catDraft.name} onChange={(e) => setCatDraft((d) => ({ ...d, name: e.target.value }))} required />
          </label>
          <label>
            Emri (EN)
            <input value={catDraft.name_en || ''} onChange={(e) => setCatDraft((d) => ({ ...d, name_en: e.target.value }))} />
          </label>
          <label>
            Shënim (AL)
            <input value={catDraft.note || ''} onChange={(e) => setCatDraft((d) => ({ ...d, note: e.target.value }))} />
          </label>
          <label>
            Shënim (EN)
            <input value={catDraft.note_en || ''} onChange={(e) => setCatDraft((d) => ({ ...d, note_en: e.target.value }))} />
          </label>
          <label>
            Renditja
            <input type="number" value={catDraft.sort ?? 0} onChange={(e) => setCatDraft((d) => ({ ...d, sort: Number(e.target.value) }))} />
          </label>
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-outline" disabled={saving}>
              Ruaj kategorinë
            </button>
            <button type="button" className="btn btn-outline" onClick={backToMenu} disabled={saving}>
              Anulo
            </button>
            <button type="button" className="danger admin-inline-danger" disabled={saving} onClick={() => removeCategory(activeCat.id)}>
              Fshi kategorinë
            </button>
          </div>
        </form>
      )}

      {!fullPage && activeCat && catItems.length > 0 && (
        <div className="menu-move">
          {!move ? (
            <button type="button" className="btn btn-outline" disabled={saving} onClick={() => setMove({ ids: new Set(), target: '' })}>
              Zhvendos artikuj në një kategori tjetër
            </button>
          ) : (
            <div className="menu-move-bar">
              <span>
                {move.ids.size} të zgjedhur nga «{activeCat.name}» →
              </span>
              <select value={move.target} onChange={(e) => setMove((m) => ({ ...m, target: e.target.value }))} disabled={saving}>
                <option value="">Zgjidhni kategorinë</option>
                {categories
                  .filter((c) => c.type === activeCat.type && c.id !== activeCat.id)
                  .map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <button type="button" className="admin-primary-btn" disabled={saving || !move.target || !move.ids.size} onClick={moveItems}>
                Zhvendos
              </button>
              <button type="button" className="btn btn-outline" disabled={saving} onClick={() => setMove((m) => ({ ...m, ids: new Set(catItems.map((i) => i.id)) }))}>
                Zgjidh të gjithë
              </button>
              <button type="button" className="btn btn-outline" disabled={saving || !move.ids.size} onClick={() => setMove((m) => ({ ...m, ids: new Set() }))}>
                Hiq zgjedhjen
              </button>
              <button type="button" className="btn btn-outline" disabled={saving} onClick={() => setMove(null)}>
                Anulo
              </button>
            </div>
          )}
        </div>
      )}

      {!fullPage && (
      <div className="admin-list">
        {catItems.map((item) => (
          <div key={item.id} className="admin-list-row">
            <div>
              {move && (
                <input
                  type="checkbox"
                  className="menu-move-check"
                  aria-label={`Zgjidh ${item.name}`}
                  checked={move.ids.has(item.id)}
                  disabled={saving}
                  onChange={() =>
                    setMove((m) => {
                      const ids = new Set(m.ids);
                      if (ids.has(item.id)) ids.delete(item.id);
                      else ids.add(item.id);
                      return { ...m, ids };
                    })
                  }
                />
              )}
              {/* The item's own photo, so the Admin sees which picture belongs to it before Ndrysho / Fshi. */}
              <span className="menu-list-thumb">
                {item.image ? <img src={mediaUrl(smallPhoto(item))} alt={item.name} loading="lazy" decoding="async" /> : <MediaPlaceholder size="thumb" />}
              </span>
              <strong>{item.name}</strong>
              {item.price > 0 && <span>{formatPrice(item.price, 'sq')}</span>}
              {!item.available && <em> (jo në dispozicion)</em>}
            </div>
            <div className="admin-list-actions">
              <button type="button" onClick={() => editItem(item)} disabled={saving}>
                Ndrysho
              </button>
              <button type="button" className="danger" disabled={saving} onClick={() => removeItem(item.id)}>
                Fshi
              </button>
            </div>
          </div>
        ))}
      </div>
      )}

      {form && form.id && !fullPage && (
        <div
          className="gal-editor-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Po ndryshoni këtë artikull"
          // Clicking the dark area around the box closes it, exactly like «Anulo» (only a press that starts on the backdrop).
          onPointerDown={(e) => {
            if (e.target === e.currentTarget && !saving && !rawImage) closeForms();
          }}
        >
          <form ref={formRef} className="gal-editor" onSubmit={saveItem}>
            <div className="gal-editor-scroll">
              <h2>Ndrysho artikullin</h2>

              {/* Photo first and large, in its own format (4:5 or 4:3); the fields come below it. */}
              <section className="gal-edit-block">
                {/* One fixed 4:5 frame (same as the Menu cards); the photo covers it. Full width on phones. */}
                <div className="menu-edit-photo">
                  {pendingImage && pendingImage.itemId === form.id ? (
                    <CropPreview file={pendingImage.file} format={pendingImage.format} crop={pendingImage.crop} />
                  ) : form.image ? (
                    <img src={mediaUrl(form.variants?.medium || form.image)} alt={form.name || ''} />
                  ) : (
                    <div className="gal-edit-empty">
                      <MediaPlaceholder size="viewer" />
                    </div>
                  )}
                </div>
                {/* Small, clearly labelled thumbnails so the right photo is replaced or removed. */}
                {(form.image || (pendingImage && pendingImage.itemId === form.id)) && (
                  <div className="menu-photo-thumbs">
                    {form.image && (
                      <figure className={`menu-photo-thumb${form.orientation === 'landscape' ? ' is-landscape' : ''}`}>
                        <img src={mediaUrl(form.variants?.small || form.image)} alt="" />
                        Fotoja aktuale
                      </figure>
                    )}
                    {pendingImage && pendingImage.itemId === form.id && (
                      <figure className={`menu-photo-thumb${pendingImage.format === 'landscape' ? ' is-landscape' : ''}`}>
                        <CropPreview file={pendingImage.file} format={pendingImage.format} crop={pendingImage.crop} />
                        Fotoja e re
                      </figure>
                    )}
                  </div>
                )}
                {confirmRemove && form.image && (
                  <div className="menu-photo-confirm" role="alertdialog" aria-label="Hiq foton">
                    <div className="menu-photo-thumbs">
                      <figure className={`menu-photo-thumb${form.orientation === 'landscape' ? ' is-landscape' : ''}`}>
                        <img src={mediaUrl(form.variants?.small || form.image)} alt="" />
                        Fotoja aktuale
                      </figure>
                    </div>
                    <p>
                      Hiqet vetëm fotoja e <strong>{form.name}</strong>. Artikulli mbetet në Meny; skedari nuk fshihet (mund të përdoret edhe në Galeri).
                    </p>
                    <div className="ballina-actions">
                      <button type="button" className="danger admin-inline-danger" disabled={saving} onClick={removeItemImage}>
                        Po, hiqe foton
                      </button>
                      <button type="button" className="btn btn-outline" disabled={saving} onClick={() => setConfirmRemove(false)}>
                        Anulo
                      </button>
                    </div>
                  </div>
                )}
                {pendingImage && pendingImage.itemId === form.id && (
                  <>
                    <p className="admin-hint">Formati: {FORMATS[pendingImage.format].label}. Fotoja e re ruhet kur shtypni «Ruaj» më poshtë.</p>
                    <div className="ballina-actions">
                      <button type="button" className="btn btn-outline" disabled={saving} onClick={() => setPendingImage(null)}>
                        Anulo foton e re
                      </button>
                    </div>
                  </>
                )}
                {form.image && !confirmRemove && !(pendingImage && pendingImage.itemId === form.id) && (
                  <button type="button" className="btn btn-outline gal-replace-btn" disabled={saving} onClick={() => setConfirmRemove(true)}>
                    Hiq foton
                  </button>
                )}
                <label className="btn btn-outline gal-replace-btn">
                  {form.image ? 'Ndrysho foton' : 'Shto foto'}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    disabled={saving}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) setRawImage({ itemId: form.id, file });
                    }}
                  />
                </label>
              </section>

              <section className="gal-edit-block">{itemFields}</section>
            </div>
            <div className="gal-editor-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Duke u ruajtur…' : 'Ruaj'}
              </button>
              <button type="button" className="btn btn-outline" onClick={closeForms} disabled={saving}>
                Anulo
              </button>
            </div>
          </form>
        </div>
      )}

      {form && !form.id && view === 'new-item' && (
        <form ref={formRef} className="admin-form" onSubmit={saveItem}>
          <h2>Artikull i ri</h2>
          {itemFields}
          <div className="admin-form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Duke u ruajtur…' : 'Ruaj'}
            </button>
            <button type="button" className="btn btn-outline" onClick={backToMenu}>
              Anulo
            </button>
          </div>
        </form>
      )}
        </>
      )}

      {rawImage && (
        <ImageCropper
          file={rawImage.file}
          formats={['landscape']}
          onCancel={() => setRawImage(null)}
          onDone={({ format, crop }) => {
            const { itemId, file } = rawImage;
            setRawImage(null);
            // Only for the item that is still open in the editor.
            if (form?.id === itemId) setPendingImage({ itemId, file, format, crop });
          }}
        />
      )}

    </div>
  );
}
