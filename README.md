# Seven Summits Lounge

Website and admin editor for Seven Summits Lounge, a restaurant, cafe and lounge bar by the river in Peja, Kosovo.

- Public site in Albanian (`/`) and English (`/en`): home ("The Ascent"), menu with search and filters, story, privacy, terms, 404.
- Admin editor at `/admin` for every text, the menu, hours, photos, events, reviews, ratings, SEO and the reservations inbox.

See `PLAN.md` for the architecture and `MISSING_CONTENT.md` for what the owner still has to send or confirm.

## Stack

Next.js 16 (App Router) on Vercel, Postgres (Neon) for content, Vercel Blob for uploads, Resend for reservation emails, Vercel Web Analytics (no cookies).

Locally, with no `DATABASE_URL`, the app uses an embedded Postgres (PGlite) stored in `./.data`, and uploads go to `./public/uploads`. Both folders are git-ignored.

## Run locally

```bash
cp .env.example .env.local   # fill ADMIN_PASSWORD (12+ chars) and ADMIN_SECRET
npm install
npm run build && npm start   # http://localhost:3000
```

Admin: http://localhost:3000/admin with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env.local`.

`npm run dev` also works, but only one process may open the embedded database at a time: stop `npm start` first.

## How content works

- All content lives in the database and is edited in the admin. Deploys never overwrite it.
- `db/migrations.ts` holds every schema and one-time data change, each with a stable id. A migration runs once per database and is recorded in `schema_migrations`. Never edit a shipped migration: add a new one.
- `db/seed.ts` is the first-run content: only verified facts. Unknown values are `[PLACEHOLDER: ...]`, never shown publicly, and listed on the admin overview.
- Edits save automatically. **Shiko** (preview) shows saved changes to the signed-in owner only. **Publiko** makes them live for everyone.

## Security

Ported from the Taverna Menata backend: scrypt password hashes, HMAC-signed session cookie (`ADMIN_SECRET`), 45 minute sliding session with a 5 hour cap, sign-out revokes every device, atomic login rate limit per IP and per email+IP, same-origin check on every write, whitelisted tables and columns for the generic admin API, uploads verified by magic bytes (no SVG), images re-encoded with sharp.

## Tests

```bash
npm run build && npm start
node --env-file=.env.local scripts/e2e-api.mjs   # 40 checks: auth, every admin action, uploads, reservations
```

## Deploy (Vercel)

1. Import the GitHub repo in Vercel (framework: Next.js).
2. Add Neon Postgres and Vercel Blob from the Storage tab (sets `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`).
3. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SECRET`, `SITE_URL`, and optionally `RESEND_API_KEY`, `RESEND_FROM`, `OWNER_NOTIFY_EMAIL`.
4. Enable Web Analytics in the project, then set `ENABLE_VERCEL_ANALYTICS=1` and redeploy.
5. Add the custom domain and redirect `www` to the apex (or the reverse) in Project Settings > Domains.

## Favicons

`public/icon.svg` is an interim mark drawn after the logo. When the vector logo arrives, replace `public/icon.svg` and `components/Logo.tsx`, then run `node scripts/make-icons.mjs`.
