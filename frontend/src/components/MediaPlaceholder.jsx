import { CircleHelp } from 'lucide-react';

const TEXT = {
  photo: { sq: 'Nuk është shtuar foto', en: 'No photo added' },
  video: { sq: 'Nuk është shtuar video', en: 'No video added' }
};

/**
 * Shown where an item has no photo (or a kept slot has no video). It fills EXACTLY the frame a
 * photo would use (absolute, inset 0), so cards keep their size. Local icon only (no network).
 * `text` names the empty place for the owner (homepage video, gallery, story photo).
 * size: 'thumb' (icon only, small lists), 'card' (icon + text), 'viewer' (larger icon + text).
 */
export default function MediaPlaceholder({ type = 'photo', size = 'card', lang = 'sq', text }) {
  const label = text || (TEXT[type] || TEXT.photo)[lang === 'en' ? 'en' : 'sq'];
  return (
    <span className={`media-placeholder media-placeholder--${size}`} role="img" aria-label={label}>
      <CircleHelp className="media-placeholder-icon" aria-hidden="true" />
      {size !== 'thumb' && <span className="media-placeholder-text">{label}</span>}
    </span>
  );
}
