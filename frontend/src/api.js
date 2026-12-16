import { MAX_VIDEO_BYTES, VIDEO_TOO_LARGE } from './limits';

export function apiUrl(path, lang) {
  const sep = path.includes('?') ? '&' : '?';
  return `${path}${sep}lang=${lang}`;
}

export async function apiGet(path, lang) {
  const res = await fetch(apiUrl(path, lang));
  if (!res.ok) throw new Error('API error');
  return res.json();
}

// The admin session lives only in an HttpOnly, SameSite=Strict cookie set by
// the server on login: it is never readable by JavaScript, so there is no
// token for this code to hold or attach. `credentials: 'include'` is what
// makes the browser send that cookie on same-origin admin requests.
export function handleAdminAuthFailure() {
  if (!window.location.pathname.startsWith('/admin/login')) {
    window.location.assign('/admin/login');
  }
}

// --- Admin session countdown -------------------------------------------------
// The server sends the remaining session time (relative, in ms) in the
// X-Session-Expires-In header of every admin response. We turn it into an
// absolute time on THIS computer's clock, so clock differences do not matter.
export const SESSION_TTL_MS = 45 * 60 * 1000; // must match TOKEN_TTL_MS in backend/middleware/auth.js
let sessionExpiresAt = null;
const sessionListeners = new Set();

export function getSessionExpiresAt() {
  return sessionExpiresAt;
}

export function subscribeSession(fn) {
  sessionListeners.add(fn);
  return () => sessionListeners.delete(fn);
}

function readSessionHeader(res) {
  const raw = res.headers.get('X-Session-Expires-In');
  if (raw === null) return;
  const ms = Number(raw);
  if (!Number.isFinite(ms)) return;
  sessionExpiresAt = Date.now() + ms;
  sessionListeners.forEach((fn) => fn());
}

/** Light keep-alive; the server renews the session on any authenticated request. */
export function pingSession() {
  return adminFetch('/ping', { method: 'POST' });
}

export async function adminFetch(path, options = {}) {
  // passive: background polling that must NOT extend the session (see backend attachAdmin).
  const { passive, ...fetchOptions } = options;
  options = fetchOptions;
  const headers = { ...options.headers };
  if (passive) headers['X-Session-Passive'] = '1';
  const body = options.body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`/api/admin${path}`, { ...options, headers, credentials: 'same-origin' });
  readSessionHeader(res);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    handleAdminAuthFailure();
    throw new Error('LOGIN_REQUIRED');
  }
  if (!res.ok) throw new Error(data.error || 'Gabim.');
  return data;
}

/**
 * Sends a form with one file. On the Vercel website a request may carry at most 4.5 MB, so the file
 * goes straight from the browser to the private Blob store (in parts, with real progress) and the
 * normal request then only names it. Locally the form itself is sent.
 */
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'];
const UPLOAD_FAILED = 'Ngarkimi dështoi (lidhja u ndërpre). Provoni përsëri.';

async function uploadThroughBlob(path, formData, onProgress) {
  const fields = {};
  let file = null;
  let name = '';
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) [file, name] = [value, key];
    else fields[key] = value;
  }
  const isVideo = name === 'video';
  if (!(isVideo ? VIDEO_TYPES : IMAGE_TYPES).includes(file.type)) {
    throw new Error(isVideo ? 'Vetëm video (MP4, WebM, MOV).' : 'Vetëm foto (JPG, PNG, WebP, GIF).');
  }
  if (isVideo && file.size > MAX_VIDEO_BYTES) throw new Error(VIDEO_TOO_LARGE);
  const maxMb = name === 'thumb' ? 4 : 12;
  if (!isVideo && file.size > maxMb * 1024 * 1024) throw new Error(`Fotoja është më e madhe se ${maxMb} MB.`);

  const random = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
  const key = `${isVideo ? 'video-sources' : 'incoming'}/${Date.now()}-${random}.tmp`;
  await pingSession(); // a session that ended is noticed before the upload, not after it
  const { upload } = await import('@vercel/blob/client');
  try {
    await upload(key, file, {
      access: 'private',
      handleUploadUrl: '/api/admin/blob-upload',
      contentType: file.type,
      multipart: file.size > 8 * 1024 * 1024,
      onUploadProgress: (p) => onProgress?.(p.percentage / 100)
    });
  } catch (err) {
    console.error('[upload]', err);
    throw new Error(UPLOAD_FAILED);
  }
  return adminFetch(path, { method: 'POST', body: { ...fields, upload: { key, type: file.type } } });
}

export async function adminUpload(path, formData) {
  if (__MEDIA_BASE__) return uploadThroughBlob(path, formData);
  const res = await fetch(`/api/admin${path}`, {
    method: 'POST',
    body: formData,
    credentials: 'same-origin'
  });
  readSessionHeader(res);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    handleAdminAuthFailure();
    throw new Error('LOGIN_REQUIRED');
  }
  if (!res.ok) {
    const err = new Error(data.error || 'Gabim.');
    if (data.error_en) err.error_en = data.error_en;
    throw err;
  }
  return data;
}

/**
 * Same as adminUpload, but reports real upload progress (0..1) through onProgress. Used for large
 * videos: fetch() cannot report upload progress.
 */
export function adminUploadWithProgress(path, formData, onProgress) {
  if (__MEDIA_BASE__) return uploadThroughBlob(path, formData, onProgress);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/admin${path}`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    xhr.onerror = () => reject(new Error(UPLOAD_FAILED));
    xhr.onload = () => {
      readSessionHeader({ headers: { get: (n) => xhr.getResponseHeader(n) } });
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        /* not JSON */
      }
      if (xhr.status === 401) {
        handleAdminAuthFailure();
        return reject(new Error('LOGIN_REQUIRED'));
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        const err = new Error(data.error || (xhr.status === 413 ? 'Videoja është shumë e madhe.' : 'Gabim.'));
        if (data.error_en) err.error_en = data.error_en;
        return reject(err);
      }
      resolve(data);
    };
    xhr.send(formData);
  });
}
