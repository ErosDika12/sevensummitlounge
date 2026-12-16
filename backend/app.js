const fs = require('fs');
const path = require('path');
const express = require('express');
const db = require('./db');
const storage = require('./storage');
const { isProduction, dataDir } = require('./env');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');
const cronRoutes = require('./routes/cron');

const app = express();

// Inline style attributes are used throughout the frontend for per-slide
// transforms/offsets computed at runtime (MediaViewer drag/position math);
// rewriting that to class toggles is out of scope for this remediation, so
// style-src keeps 'unsafe-inline' as a narrow, documented exception. No
// other directive allows inline or eval'd script.
// On Vercel the pages themselves are served by the CDN with the same headers from vercel.json.
// With the Blob stores the browser loads media from the public one and uploads straight to them.
const mediaHost = storage.usesBlob ? ` ${storage.publicBase}` : '';
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${mediaHost}`,
  `media-src 'self' blob:${mediaHost}`,
  "font-src 'self'",
  `connect-src 'self'${mediaHost}${storage.usesBlob ? ' https://vercel.com https://*.blob.vercel-storage.com' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // The Contact page embeds a Google Maps iframe (maps.google.com); nothing
  // else on the site uses frames, and the site itself refuses to be framed
  // via frame-ancestors below.
  "frame-src https://maps.google.com https://www.google.com",
  "frame-ancestors 'none'"
].join('; ');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Content-Security-Policy', CSP);
  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  next();
});

// Sensitive-looking paths must 404, not fall through to the SPA's
// index.html. The server reads straight off this filesystem, so these must never be served.
const SENSITIVE_PATH_RE = /(^\/\.|\/\.env|\/\.git|\.db(-wal|-shm)?$|\/backend\/|^\/(package(-lock)?|vercel)\.json$|\.(sql|log|bak|yml|yaml)$)/i;
app.use((req, res, next) => {
  if (SENSITIVE_PATH_RE.test(req.path)) return res.status(404).type('text/plain').send('Not found');
  next();
});

app.use(express.json({ limit: '2mb' }));

// Local development only: on Vercel these files come straight from the public Blob store.
if (!storage.usesBlob) {
  app.use('/uploads', express.static(path.join(dataDir(), 'uploads'), { maxAge: '7d' }));
}
app.use('/api', (_req, res, next) => {
  const orig = res.json.bind(res);
  res.json = (body) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return orig(body);
  };
  next();
});
// The database is ready (schema, seed, main admin) before anything reads it.
app.use('/api', (_req, res, next) => {
  db.ready().then(() => next(), (err) => {
    console.error('[start]', err.message);
    res.status(503).json({ error: 'Shërbimi nuk është gati. Provoni përsëri pas pak.' });
  });
});
app.use('/api/cron', cronRoutes);
app.use('/api', publicRoutes);
// Admin responses (API and the /admin shell) must never be stored by browsers
// or shared caches: they can carry per-user data.
app.use(['/admin', '/api/admin'], (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use('/api/admin', (_req, res, next) => {
  const orig = res.json.bind(res);
  res.json = (body) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return orig(body);
  };
  next();
});
app.use('/api/admin', adminRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Nuk u gjet.' }));

app.use((err, _req, res, _next) => {
  // Postgres errors carry table and column names: log them, show a general message.
  const internal = Boolean(err.severity) || (err.status || 400) >= 500;
  if (internal) console.error('[error]', err.message);
  // Class 23 = a required value is missing or refers to something that does not exist.
  const status = err.severity ? (String(err.code).startsWith('23') ? 400 : 500) : err.status || 400;
  res.status(status).json({ error: internal ? 'Të dhënat nuk u ruajtën. Kontrolloni fushat dhe provoni përsëri.' : err.message || 'Gabim.' });
});

const dist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  // Vite emits content-hashed filenames under /assets, so they can be cached forever.
  app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true, fallthrough: true }));
  // The Admin SPA shell is served explicitly, before the generic static/fallback
  // handlers, with no-store set on the response itself. sendFile() would otherwise
  // write its own Cache-Control, and cacheControl:false stops it from doing so.
  const adminShell = path.join(dist, 'index.html');
  app.get(['/admin', '/admin/*'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(adminShell, { cacheControl: false, lastModified: false, etag: false });
  });
  // index.html names the current hashed assets, so browsers must revalidate it on every visit
  // (no-cache); otherwise a phone can keep showing an old build after a deploy.
  const noCacheShell = (res, filePath) => {
    if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
  };
  app.use(express.static(dist, { index: 'index.html', setHeaders: noCacheShell }));
  // Every page of the site is the same index.html; any other address gets the not-found page
  // with status 404 (on Vercel: vercel.json and dist/404.html do the same).
  const PAGES = ['/menu', '/gallery', '/about', '/contact', '/privacy', '/terms'];
  app.get(/^\/(?!api|uploads).*/, (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.status(PAGES.includes(req.path.replace(/(.)\/$/, '$1')) ? 200 : 404);
    res.sendFile(path.join(dist, 'index.html'), { cacheControl: false });
  });
}

module.exports = app;
