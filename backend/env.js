const path = require('path');

// Production = running on Vercel (production and preview deployments), or NODE_ENV says so.
// Local `node server.js` / `npm run dev` is never production.
const isVercel = Boolean(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'development');
const isProduction = isVercel || process.env.NODE_ENV === 'production';

/** Postgres connection string. Required everywhere; there is no file database to fall back to. */
function databaseUrl() {
  const url = process.env.SITE_DATABASE_URL;
  if (!url) {
    throw new Error('FATAL: SITE_DATABASE_URL is required. Locally, run `npm run db:local` and use the address it prints.');
  }
  return url;
}

/**
 * Folder for uploaded files when Vercel Blob is not used (local development and tests only).
 * In production files always go to Vercel Blob: the disk there is wiped between requests.
 */
function dataDir() {
  if (isProduction) throw new Error('FATAL: uploads on disk are for local development only. Configure Vercel Blob.');
  const dir = process.env.DATA_DIR;
  return dir ? path.resolve(dir) : path.join(__dirname, '..', '.data');
}

module.exports = { isVercel, isProduction, databaseUrl, dataDir };
