import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRoot = path.resolve(process.env.DATA_DIR || path.join(__dirname, '../.data'), 'uploads');
const backend = process.env.VITE_API_URL || 'http://localhost:4000';
// Public address used in the static share tags (og:url / og:image) of index.html. Set SITE_URL to
// the custom domain; without it Vercel's own address of the project is used.
const vercelHost = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
const siteUrl = (process.env.SITE_URL || (vercelHost ? `https://${vercelHost}` : 'http://localhost:4000')).replace(/\/$/, '');
// Public address of the Blob store with the photos and videos; empty = the server's own disk.
// Only the store id is taken from the token, never the secret part (same rule as backend/storage.js).
const storeId = (process.env.BLOB_READ_WRITE_TOKEN || '').split('_')[3];
const mediaBase = storeId ? `https://${storeId.toLowerCase()}.public.blob.vercel-storage.com` : '';

// Keep the browser's Host header so the backend's same-origin (CSRF) check
// matches the Origin header; a string target would rewrite Host to the backend.
const apiProxy = { '/api': { target: backend, changeOrigin: false } };

const CONTENT_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime'
};

function serveLocalUploads() {
  function handler(req, res, next) {
    const rel = decodeURIComponent((req.url || '').split('?')[0] || '');
    const filePath = path.normalize(path.join(uploadsRoot, rel));
    if (!filePath.startsWith(uploadsRoot + path.sep) && filePath !== uploadsRoot) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      next();
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.setHeader('Content-Type', CONTENT_TYPES[ext] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    fs.createReadStream(filePath).pipe(res);
  }

  return {
    name: 'serve-local-uploads',
    configureServer(server) {
      server.middlewares.use('/uploads', handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/uploads', handler);
    }
  };
}

function injectSiteUrl() {
  return {
    name: 'inject-site-url',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl)
  };
}

// Vercel answers an unknown address with 404.html and status 404; React then shows the not-found page.
function notFoundPage() {
  return {
    name: 'not-found-page',
    closeBundle: () => fs.copyFileSync(path.join(__dirname, 'dist/index.html'), path.join(__dirname, 'dist/404.html'))
  };
}

export default defineConfig({
  define: { __MEDIA_BASE__: JSON.stringify(mediaBase), __SITE_URL__: JSON.stringify(siteUrl) },
  plugins: [react(), serveLocalUploads(), injectSiteUrl(), notFoundPage()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // /uploads is served from the local uploads folder on disk
    proxy: apiProxy
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    proxy: apiProxy
  }
});
