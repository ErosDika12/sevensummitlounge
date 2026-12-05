# Seven Summits Lounge

Website for Seven Summits Lounge, a restaurant, cafe and lounge bar by the river in Peja, Kosovo.

- Public site in Albanian (`/`) and English (`/en`): home, menu with search and filters, story, privacy, terms, 404.
- No admin, no database, no forms. All content lives in three files in `content/`. Change a file, push, and Vercel rebuilds the site in about two minutes.

See `MISSING_CONTENT.md` for what the owner still has to send or confirm.

## Stack

Next.js 16 (App Router), every page prerendered at build time, on Vercel. Vercel Web Analytics (no cookies).

## Run locally

```bash
npm install
npm run build && npm start   # http://localhost:3000
```

## Editing content

Edit the JSON files on GitHub (pencil icon) or in any editor, then commit to `main`. Every text has an Albanian (`sq`) and an English (`en`) version. Keep the quotes and commas: if the file is broken, the build fails and the live site stays as it was.

### Menu and prices: `content/menu.json`

Categories in the order they appear, each with its dishes in order. A dish:

```json
{
  "name": { "sq": "Rizoto me kërpudha", "en": "Mushroom risotto" },
  "description": { "sq": "Me parmixhano.", "en": "With parmesan." },
  "price": 8.5,
  "allergens": ["milk"],
  "allergensConfirmed": true,
  "visible": true,
  "soldOut": false,
  "photo": "/media/web/food-risotto-2000.webp",
  "photoAlt": null,
  "tags": ["vegetarian"],
  "mealTimes": ["lunch", "evening"],
  "signatureOrder": null
}
```

- `price`: euros, with a dot (`8.5` is 8,50 €). `null` shows no price.
- A dish is on the site only when **all** of these hold: `visible` is `true`, `allergensConfirmed` is `true`, the name has no `[CHECK]`, and its category has `"visible": true`.
- `allergens`: any of `gluten`, `crustaceans`, `eggs`, `fish`, `peanuts`, `soy`, `milk`, `nuts`, `celery`, `mustard`, `sesame`, `sulphites`, `lupin`, `molluscs`.
- `tags`: any of `vegetarian`, `vegan`, `spicy`, `no_pork`, `gluten_free`, `signature`, `breakfast`, `light`, `filling`, `drink`. `mealTimes`: `morning`, `lunch`, `evening`.
- `soldOut: true` greys the dish out instead of hiding it. `signatureOrder: 1` to `6` puts it among the home page favourites.
- `photo`: a file from `public/media/web/` (add new photos with `npm run media`), or `null`.

### Events: `content/events.json`

```json
{
  "events": [
    {
      "title": { "sq": "Natë me muzikë live", "en": "Live music night" },
      "date": "2027-01-15",
      "time": "21:00",
      "type": "music_live",
      "poster": null
    }
  ]
}
```

- `type`: `music_live`, `dj`, `sport` or `evening`. `date` is `YYYY-MM-DD`, `time` is Peja time.
- Optional: `description` (`sq`/`en`), `poster` (a `/media/web/...` file) and `posterAlt`.
- Past events disappear on their own, 6 hours after they start. Delete old ones from the file now and then.

### Hours, contact and texts: `content/site.json`

- `hours`: one row per weekday, `0` is Monday. `"closed": true` for a day off. `closures`: holidays, e.g. `{ "date_from": "2026-12-31", "date_to": "2027-01-01", "note": { "sq": "Festë", "en": "Holiday" } }`.
- `business`: phone, address, map link, Instagram, WhatsApp number (digits only).
- `whatsappEnabled`: `false` until the owner confirms the WhatsApp number; `true` shows the WhatsApp buttons with a pre-filled booking message.
- `home`, `story`, `spaces`, `seasonal`, `rituals`, `ratings`, `seo`, `legal`: the page texts. Anything starting with `[PLACEHOLDER:` is never shown.

## Deploy (Vercel)

1. Import the GitHub repo in Vercel (framework: Next.js). Set `SITE_URL`.
2. Enable Web Analytics in the project, then set `ENABLE_VERCEL_ANALYTICS=1` and redeploy.
3. Add the custom domain and redirect `www` to the apex (or the reverse) in Project Settings > Domains.

## Favicons

`public/icon.svg` is an interim mark drawn after the logo. When the vector logo arrives, replace `public/icon.svg` and `components/Logo.tsx`, then run `node scripts/make-icons.mjs`.
