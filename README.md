# Seven Summits Lounge

Website and admin panel in Albanian and English.

- `frontend/`: React (Vite). Public pages and the admin at `/admin`.
- `backend/`: Express. On Vercel it runs as one function, `api/index.js`.
- Database: Postgres (Neon). Photos, videos and backups: two Vercel Blob stores.

## Work on this computer

1. `npm install`, then `npm run install:all`
2. `npm run db:local` in its own window. It starts a local Postgres and prints its address.
3. Set `SITE_DATABASE_URL` to that address (see `.env.example`), then `npm run build` and `npm start`.
4. Open http://localhost:4000. The admin is at http://localhost:4000/admin.

`npm test` runs every test. It needs step 2.

Local files go to `.data/`. Never put real keys in the repository.

## Vercel

Every push to a branch makes a preview. `main` is the live website. Settings are in `vercel.json`.

| Variable | What it is |
| --- | --- |
| `SITE_DATABASE_URL` | Neon database, connected with the prefix `SITE` |
| `BLOB_READ_WRITE_TOKEN` | Public Blob store: photos and videos on the website |
| `PRIVATE_BLOB_READ_WRITE_TOKEN` | Private Blob store, connected with the prefix `PRIVATE_BLOB`: originals, backups |
| `ADMIN_PASSWORD` | First password of the main admin, 12 characters or more |
| `ADMIN_SECRET` | Signs admin sessions, 64 random characters or more |
| `CRON_SECRET` | Lets only Vercel start the daily backup |
| `SITE_URL` | Optional: the custom domain, e.g. `https://example.com` |

With a different public Blob store, also change its address in `vercel.json` (Content-Security-Policy).

## Editing

Everything is edited in the admin: texts, menu, optional prices, photos, videos, contact, ratings,
legal pages and editors. An empty price shows nothing on the website.

Backups: see [BACKUPS.md](BACKUPS.md). Missing from the owners: [MISSING_CONTENT.md](MISSING_CONTENT.md).
