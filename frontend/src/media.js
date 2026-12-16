// Photos and videos are stored as /uploads/... paths. On Vercel the files live in the public Blob
// store (__MEDIA_BASE__, see vite.config.js); locally the server itself serves them.
export function mediaUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const local = path.startsWith('/') ? path : `/${path}`;
  return local.startsWith('/uploads/') ? `${__MEDIA_BASE__}${local}` : local;
}

/** Price in EUR as the visitor reads it; '' when the item has no price. */
export function formatPrice(price, lang) {
  if (!(Number(price) > 0)) return '';
  const amount = Number(price).toFixed(2);
  return lang === 'en' ? `€${amount}` : `${amount.replace('.', ',')} €`;
}

const MENU_RATIO = { portrait: '4 / 5', landscape: '4 / 3' };
const MENU_WIDTHS = { portrait: { medium: 720, large: 1080 }, landscape: { medium: 960, large: 1440 } };

/** A Menu item's photo at one size ('small' | 'medium' | 'large'), or its single older photo. */
export function menuPhoto(item, size) {
  // Only an object has sizes: on JSON text, 'text'.small would be String.prototype.small (a function).
  const v = item?.variants && typeof item.variants === 'object' ? item.variants : null;
  const url = v?.[size];
  return (typeof url === 'string' && url) || item?.image || '';
}

/** A Menu item as the shared viewer expects it: largest photo, sizes to choose from, and its shape. */
export function menuViewerItem(item) {
  const v = item.variants;
  const w = MENU_WIDTHS[item.orientation];
  return {
    ...item,
    image: v?.large || item.image,
    srcSet: v && w ? `${mediaUrl(v.medium)} ${w.medium}w, ${mediaUrl(v.large)} ${w.large}w` : undefined,
    ratio: MENU_RATIO[item.orientation]
  };
}

// Pixel widths of the server-generated Gallery derivatives, per orientation (see backend/gallery-media.js).
export const GALLERY_WIDTHS = {
  portrait: { small: 360, medium: 720, large: 1080, ratio: '4 / 5' },
  landscape: { small: 480, medium: 960, large: 1440, ratio: '4 / 3' }
};

/** One Gallery photo row in the shape the grid and the Gallery viewer share (Gallery page and homepage). */
export function galleryPhotoItem(m, title) {
  const alt = m.alt && m.alt !== 'Seven Summits Lounge' ? m.alt : '';
  const v = m.variants;
  const spec = GALLERY_WIDTHS[m.orientation];
  // Rows without derivatives (legacy photos) keep their single stored image.
  const hasDerivatives = Boolean(v && spec);
  return {
    id: `photo-${m.id}`,
    type: 'photo',
    // The viewer shows the medium derivative (720/960 px), never the full original.
    image: hasDerivatives ? v.medium : m.image,
    gridSrc: mediaUrl(hasDerivatives ? v.small : m.thumb),
    gridSrcSet: hasDerivatives ? `${mediaUrl(v.small)} ${spec.small}w, ${mediaUrl(v.medium)} ${spec.medium}w` : undefined,
    // Viewer: medium on phones, large (1080/1440 px) on big screens; the grid keeps small/medium.
    srcSet: hasDerivatives && v.large ? `${mediaUrl(v.medium)} ${spec.medium}w, ${mediaUrl(v.large)} ${spec.large}w` : undefined,
    ratio: hasDerivatives ? spec.ratio : undefined,
    name: m.alt || title,
    caption: alt,
    created_at: m.created_at
  };
}
