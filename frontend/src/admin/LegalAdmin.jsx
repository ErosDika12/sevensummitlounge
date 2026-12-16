import { useEffect, useRef, useState } from 'react';
import { adminFetch } from '../api';
import { copyrightDefaults, paragraphs, privacyDefaults, termsDefaults } from '../legalDefaults';

// Admin → Policy, Terms & Copyright. The only editor of these six settings (section "legal").
// Each block saves ONLY its own two keys, so saving one block never overwrites another with stale text.
// An empty field means the website shows its built-in text (shown here as the placeholder).
const LANGS = [
  { code: 'sq', label: 'Shqip' },
  { code: 'en', label: 'English' }
];

const BLOCKS = [
  {
    id: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'Politika e privatësisë: faqja /privacy',
    base: 'privacy_text',
    page: '/privacy',
    multiline: true,
    defaults: { sq: privacyDefaults.sq.paras, en: privacyDefaults.en.paras }
  },
  {
    id: 'terms',
    title: 'Terms of Use',
    subtitle: 'Kushtet e përdorimit: faqja /terms',
    base: 'terms_text',
    page: '/terms',
    multiline: true,
    defaults: { sq: termsDefaults.sq.paras, en: termsDefaults.en.paras }
  },
  {
    id: 'copyright',
    title: 'Copyright',
    subtitle: 'Teksti në mes të footer-it, në çdo faqe',
    base: 'copyright_text',
    multiline: false,
    defaults: copyrightDefaults
  }
];

const FOOTER_LINKS = {
  sq: ['Politika e privatësisë', 'Kushtet e përdorimit'],
  en: ['Privacy Policy', 'Terms of Use']
};

const keysOf = (block) => LANGS.map(({ code }) => `${block.base}_${code}`);
const pick = (values, keys) => Object.fromEntries(keys.map((k) => [k, values[k] ?? '']));

/** The shared footer as visitors see it: slogan left, copyright centred, links right. */
function FooterPreview({ lang, slogan, copyright }) {
  const [privacy, terms] = FOOTER_LINKS[lang];
  return (
    <div className="legal-footer-preview" aria-label={`Footer (${lang === 'sq' ? 'Shqip' : 'English'})`}>
      <span className="legal-footer-slogan">{slogan}</span>
      <span className="legal-footer-copy">{copyright}</span>
      <span className="legal-footer-links">
        {privacy} <span aria-hidden="true">|</span> {terms}
      </span>
    </div>
  );
}

function LegalBlock({ block, saved, slogans, onSaved }) {
  const keys = keysOf(block);
  const [draft, setDraft] = useState(() => pick(saved, keys));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ text: '', error: false });
  const savingRef = useRef(false);
  const dirty = keys.some((k) => (draft[k] ?? '') !== (saved[k] ?? ''));

  async function save(e) {
    e.preventDefault();
    if (savingRef.current || !dirty) return; // one request at a time
    savingRef.current = true;
    setSaving(true);
    setMsg({ text: '', error: false });
    const body = pick(draft, keys);
    try {
      await adminFetch('/settings?section=legal', { method: 'PUT', body });
      onSaved(body);
      setMsg({ text: 'Ruajtur. Teksti i ri shfaqet në faqe pas rifreskimit.', error: false });
    } catch (err) {
      if (err.message !== 'LOGIN_REQUIRED') setMsg({ text: err.message || 'Ruajtja dështoi.', error: true });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function cancel() {
    setDraft(pick(saved, keys));
    setMsg({ text: 'Anuluar. Teksti i publikuar nuk ndryshoi.', error: false });
  }

  return (
    <form className="admin-form legal-block" onSubmit={save} aria-labelledby={`legal-${block.id}`}>
      <div className="legal-block-head">
        <h2 id={`legal-${block.id}`}>{block.title}</h2>
        <p className="admin-hint">{block.subtitle}</p>
      </div>
      <p className="admin-hint">
        {block.multiline
          ? 'Bosh = teksti i paracaktuar i faqes (shfaqet si sugjerim). Çdo rresht i ri është një paragraf i ri.'
          : 'Bosh = teksti i paracaktuar (shfaqet si sugjerim).'}
      </p>

      <div className="legal-langs">
        {LANGS.map(({ code, label }) => {
          const key = `${block.base}_${code}`;
          const value = draft[key] ?? '';
          const fallback = block.defaults[code];
          const shown = block.multiline ? paragraphs(value, fallback).length : null;
          return (
            <label key={key} className="legal-field">
              <span className="legal-field-label">{label}</span>
              {block.multiline ? (
                <textarea
                  rows={10}
                  value={value}
                  placeholder={fallback.join('\n')}
                  onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                  disabled={saving}
                />
              ) : (
                <input
                  value={value}
                  placeholder={fallback}
                  onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                  disabled={saving}
                />
              )}
              {block.multiline && (
                <span className="legal-field-note">
                  {value.trim() ? `${shown} paragrafë` : `Bosh → teksti i paracaktuar (${shown} paragrafë)`}
                </span>
              )}
            </label>
          );
        })}
      </div>

      {block.id === 'copyright' && (
        <div className="legal-preview">
          <p className="legal-preview-title">Si duket në footer</p>
          {LANGS.map(({ code }) => (
            <FooterPreview
              key={code}
              lang={code}
              slogan={slogans[code]}
              copyright={(draft[`copyright_text_${code}`] ?? '').trim() || block.defaults[code]}
            />
          ))}
        </div>
      )}

      {msg.text && (
        <p className={msg.error ? 'admin-error' : 'admin-msg'} role="status">
          {msg.text}
        </p>
      )}
      <div className="legal-actions">
        <button type="submit" className="admin-primary-btn" disabled={saving || !dirty}>
          {saving ? 'Duke u ruajtur…' : `Ruaj ${block.title}`}
        </button>
        <button type="button" className="btn btn-outline" onClick={cancel} disabled={saving || !dirty}>
          Anulo ndryshimet
        </button>
        {block.page && (
          <a className="legal-page-link" href={block.page} target="_blank" rel="noopener noreferrer">
            Shiko faqen
          </a>
        )}
      </div>
    </form>
  );
}

/**
 * Privacy Policy, Terms of Use and Copyright: the one editor of these six settings, shown inside
 * Admin → Ballina and on its shortcut page /admin/legal (same fields, same per-block saving).
 */
export function LegalBlocks() {
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch('/settings')
      .then(setSaved)
      .catch((err) => setError(err.message === 'LOGIN_REQUIRED' ? '' : err.message || 'Ngarkimi dështoi.'));
  }, []);

  // Same slogan the public footer shows for each language (English has no fallback to Albanian there).
  const slogans = saved ? { sq: saved.tagline_sq || saved.tagline || '', en: saved.tagline_en || '' } : { sq: '', en: '' };

  return (
    <>
      {error && <p className="admin-error">{error}</p>}
      {!saved && !error && <p className="admin-lead">Duke u ngarkuar…</p>}
      {saved &&
        BLOCKS.map((block) => (
          <LegalBlock
            key={block.id}
            block={block}
            saved={saved}
            slogans={slogans}
            onSaved={(values) => setSaved((s) => ({ ...s, ...values }))}
          />
        ))}
    </>
  );
}

export default function LegalAdmin() {
  return (
    <div className="admin-page legal-admin">
      <h1>Policy, Terms &amp; Copyright</h1>
      <p className="admin-lead">Tekstet ligjore të faqes dhe Copyright-i në footer, në shqip dhe në anglisht (edhe te Ballina).</p>
      <LegalBlocks />
    </div>
  );
}
