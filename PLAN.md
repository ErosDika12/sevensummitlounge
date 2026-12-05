> Note (v10, December 2026): the admin, database and booking form described below were removed. Content now lives in content/*.json; see README.md.

# PLAN: Seven Summits Lounge website

Status: **approved by Eros on 28 Nov 2026, built.** Changes made during the build are listed in section 11.

---

## 1. What I learned from `reference-menata`

Source: `ErosDika12/taverna-menata` (private), latest commit `cd7f439`.

| Area | Menata | Reuse? |
|---|---|---|
| Stack | Express API + SQLite (better-sqlite3) + React 18 / Vite SPA, React Router, lucide-react | Pattern yes, runtime no (see 2) |
| Hosting | **Railway**, not Vercel. SQLite and uploads on a persistent volume (`DATA_DIR=/data`) | No: this site must run on Vercel |
| Content | Everything in the database, bilingual `*_sq` / `*_en` columns, `settings` key/value table, numbered migrations in `schema_migrations`, seed runs once | Yes |
| Auth | `/admin` login, scrypt password hashes (self-describing `scrypt$N$r$p$salt$hash`), HMAC-signed tokens from `ADMIN_SECRET`, `token_version` to kill sessions, 45 min sliding + 5 h hard cap, login rate limit per IP and per email, CSRF middleware, server refuses to boot in production with weak/missing secrets | Yes, ported 1:1 in logic |
| Uploads | multer, random filenames, magic-byte check (no SVG), sharp resize/crop | Yes, but stored in Vercel Blob |
| Admin UI | Sidebar sections (Ballina, Menu, Gallery, Historia, Contact, Legal, Admins), `useSettingsForm` save pattern, image cropper | Pattern yes, visual redesign (Notion-like) |
| i18n | `LanguageProvider`, language in localStorage | No: prompt requires `/` and `/en` URLs with `hreflang` |
| Visual design | Menata colours, fonts (France), layout, copy, section order | **Not reused** |

## 2. Stack (and why it differs from Menata)

The prompt asks for the Menata stack *and* Vercel. Menata relies on SQLite on a writable disk, which Vercel serverless functions do not have. A SPA also makes per-page Open Graph, `hreflang`, JSON-LD and Lighthouse SEO 95+ harder. So:

- **Next.js 15 (App Router, TypeScript)** on **Vercel**. Server-rendered pages per language (`/` = sq, `/en` = en), `next/font` self-hosted fonts, `next/image` for `srcset`, built-in `sitemap.ts`, `robots.ts`, `generateMetadata` for OG per page.
- **Postgres (Neon via Vercel Marketplace)** replaces SQLite. Same data model and same migration idea (numbered SQL files + `schema_migrations` table, seed once). Query layer: plain SQL with `@neondatabase/serverless` (no ORM, close to Menata's raw `better-sqlite3` style).
- **Vercel Blob** replaces the `/data/uploads` volume. Images processed with `sharp` on upload: WebP + AVIF, max 2000 px, EXIF stripped.
- **Auth:** Menata's logic ported: scrypt hash, HMAC token in an httpOnly Secure SameSite=Strict cookie, `token_version`, rate limit stored in Postgres (in-memory maps don't survive serverless), CSRF check on every mutating admin request. Env vars only: `ADMIN_PASSWORD` (bootstrap), `ADMIN_SECRET`, `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `RESEND_API_KEY`, `OWNER_NOTIFY_EMAIL`.
- **Email** for new reservations: Resend (free tier).
- **Publishing:** pages use ISR with on-demand `revalidatePath` when the admin clicks Publish, so the public site stays static and fast.
- **Motion:** `motion` (Framer Motion) for layout transitions on the menu and onboarding; CSS for everything else. All gated by `prefers-reduced-motion`.
- **Icons:** `lucide-react`, one stroke width (1.5) everywhere.
- **Analytics:** Vercel Web Analytics (cookieless), so no consent banner.
- **Styling:** CSS Modules + CSS custom properties (design tokens). No Tailwind, so there's no `rounded-full` risk and the look is not template-like.

Fonts: **Fraunces** (display, variable, supports ë/ç) + **Inter** (text). One pair, self-hosted via `next/font`.

## 3. Data model (Postgres)

All user-facing text is stored as two columns `*_sq` and `*_en`.

| Table | Fields |
|---|---|
| `settings` | key/value JSON: business info (phone, email, email_public flag, address, plus code, coords, map URL, Instagram, tours URL, WhatsApp, Viber), hero media, homepage section text, story text, SEO titles/descriptions per page, legal page text |
| `opening_hours` | weekday 0-6, opens, closes, closed flag |
| `closures` | date_from, date_to, note_sq/en (holidays, special closures) |
| `menu_categories` | id, slug, name_sq/en, icon (lucide name), sort, visible |
| `menu_items` | id, category_id, name_sq/en, description_sq/en, price_cents (nullable = placeholder), image_url, tags[] (vegetarian, vegan, spicy, signature, breakfast, no_pork, light, filling, drink), meal_times[] (morning, lunch, evening), sort, visible, sold_out, signature_order |
| `gallery` | id, image_url, width, height, alt_sq/en (required), group (terrace, interior, river, winter), sort |
| `story_peaks` | peak, continent_sq/en, height_m, year, sort (7 rows, years marked CONFIRM) |
| `story_photos` | image_url, alt_sq/en, caption_sq/en, sort |
| `events` | id, starts_at, title_sq/en, description_sq/en, poster_url, alt_sq/en. Public query: `starts_at >= now()` |
| `reviews` | id, reviewer_name, platform, review_month, rating, text (verbatim, original language), source_url, visible, sort |
| `ratings` | platform, score, review_count, checked_on, source_url |
| `reservations` | id, name, phone, date, time, guests, note, status (new/confirmed/declined), created_at, ip_hash. Auto-deleted 90 days after the reservation date (matches privacy policy) |
| `admins`, `admin_activity`, `login_attempts` | as Menata |
| `trash` | soft-deleted rows as JSON for 30 days (powers "Undo" for deletes) |
| `drafts` | unpublished edits per section, for "Preview before publish" |
| `schema_migrations` | as Menata |

Seed: only the verified facts from master prompt section 3, the four verified reviews, the two ratings, the seven peaks, the 11 empty menu categories. Everything unknown is a `[PLACEHOLDER: ...]` value and listed in `MISSING_CONTENT.md`.

## 4. Pages

| Route | Content |
|---|---|
| `/` and `/en` | Homepage "The Ascent": Hero (base camp), Story, Menu preview, Find your table, The place, Evenings (auto-hidden), What guests say, Summit / Reserve, Footer |
| `/menu`, `/en/menu` | Full menu: search, category tabs with icons, filters (vegetarian, vegan, no pork, spicy, breakfast all day), empty state, Find your table flow |
| `/story`, `/en/story` | Longer story, peaks list, expedition photos (built, hidden from nav until owner sends text and photos) |
| `/privacy`, `/en/privacy` | Privacy Policy (Law No. 06/L-082 + GDPR-style), marked "owner to review" |
| `/terms`, `/en/terms` | Terms and Conditions |
| `not-found` | "You took a wrong trail", link home, both languages |
| `/admin/*` | Editor (noindex) |
| `/api/reserve` | Reservation endpoint |
| `sitemap.xml`, `robots.txt`, `site.webmanifest`, icons, OG images | Generated |

Main nav (5 items, Hick's Law): Menu, Story (anchor on home), Gallery, Events, Reserve (button).

## 5. Components

`Header` (logo left, nav, language switch, Reserve button), `LanguageSwitch`, `AltitudeIndicator`, `OpenNowBadge` (reads hours + closures in Europe/Belgrade time), `Hero` (photo or MP4/WebM loop with poster), `StorySection`, `PeaksTimeline`, `SignatureItems`, `FindYourTable` (3 steps + `SummitFlag` SVG drawing once), `Gallery` + `Lightbox` (keyboard, focus trap), `EventsList`, `RatingsStrip`, `ReviewCard`, `ReservationForm` (inline validation, honeypot, rate limit, success state), `MapEmbed` (click-to-load static map so no third-party cookies before consent), `HoursTable`, `Footer`, `Reveal` (fade + 16 px rise, once), `MenuSearch`, `CategoryTabs`, `FilterChips` (4-8 px radius, not pills), `MenuItemCard`, `JsonLd`.

Admin: `AdminShell` (sidebar, mobile drawer), `SaveIndicator` (Saving / Saved), `InlineText` (sq/en side by side or tabbed on phone), `SortableList` (dnd-kit, touch-friendly), `ImageUpload` (client-side preview, server-side sharp), `UndoToast`, `PreviewBar`, `ReservationsInbox`.

## 6. Admin features

Login (rate-limited), then sections: Dashboard (new reservations, missing content count), Business info, Hours and closures, Menu (categories + items, drag reorder, hide/show, sold out, tags, photo), Homepage text + signature items (pick 6), Story (text, photos, peaks), Gallery (upload, reorder, delete, alt text required in both languages), Events, Reviews (with note "Only paste real reviews, word for word."), Ratings (score, count, date checked, source link), Hero media (photo or video, size check under 3 MB), Reservations inbox (new/confirmed/declined, email to owner on new), SEO, Legal pages, Password.

UX: autosave with visible "Saved", Undo on every delete (30-day trash), Preview (draft mode) then Publish, works at 375 px, keyboard shortcuts (Ctrl+S save, Esc close).

## 7. Design system

- Colours (60-30-10): snow `#F5F2EC` base, navy `#0E2A47` text/header/footer/dark sections, alpenglow `#D9653B` only on "Reserve a table" (Von Restorff), stone greys `#E4DED4`, `#B9B1A4`, `#6B655C` for borders/muted text. Accent text on snow is checked for AA; if `#D9653B` fails for white button text at body size, the button uses a slightly darker `#B9502A`-range shade, verified with a contrast checker.
- No gradients except a subtle dark overlay on the hero photo for legibility. No purple.
- 4/8 px spacing grid, 1 px borders, radius 6 px on buttons and inputs.
- Type scale: Fraunces for H1/H2 (large, tight leading), Inter for everything else. `text-wrap: balance` on headings to avoid orphans.
- Motion 200-500 ms, ease-out, one reveal per element, once.

## 8. UX laws, where each is applied

| Law | Where |
|---|---|
| Jakob's Law | Logo top-left, Menu + Reserve top-right, tappable `tel:` phone, hours + map in footer, menu as HTML (no PDF) |
| Hick's Law | 5-item nav, one primary action per screen, max 3 options per onboarding step, menu categories as tabs |
| 60-30-10 | Tokens above, enforced by CSS variables only (no ad-hoc colours) |
| Von Restorff | Only "Reserve a table" uses the accent colour on any screen |
| Aesthetic-Usability | Fixed aspect ratios, aligned grid, sharp real photos, balanced headings, consistent spacing |
| Peak-End | Peak: Story section with Mrika at the summit. End: Summit / Reserve section and the success state "Table requested. We'll confirm by phone. See you at the summit." |

## 9. Build stages (commit after each)

1. **Data + admin:** Next.js scaffold, Postgres migrations + seed, auth, all admin sections, uploads, reservations API + email.
2. **Public pages:** homepage sections, menu page, story, privacy, terms, 404, i18n routes, SEO, JSON-LD, sitemap, icons, OG images.
3. **Motion:** reveals, altitude indicator, menu layout transitions, onboarding, summit flag, reduced-motion.
4. **Polish:** section 12 checklist, Lighthouse 95+ mobile, 375/768/1280/1920, zero console errors.

After each stage: `next build`, Lighthouse (mobile), 375 px check, fix every console error.

## 10. Blockers I can't solve alone

- **No `/assets/photos`, `/assets/menu` or logo file** were in the folder. Without real photos the hero, gallery and story will show neutral, clearly labelled placeholders (no AI or stock images).
- **Custom domain** not given.
- Vercel and Neon accounts must be linked (the Vercel MCP connector needs authorising via `/mcp`, or I use the Vercel CLI if you're logged in).
- Resend API key for owner emails.

Full list in `MISSING_CONTENT.md`.

## 11. Changes during the build

- **Next.js 16** (current stable) instead of 15. Middleware is now `proxy.ts`: it serves Albanian at `/` (internally `/sq`) and English at `/en`.
- **Bilingual fields are JSONB** `{"sq": "...", "en": "..."}` instead of `*_sq` / `*_en` column pairs. Same data, simpler admin code.
- **Styling** is one global token-based stylesheet (`app/site.css`) plus `app/admin/admin.css`, instead of CSS Modules. No Tailwind.
- **Preview and publish** use Next draft mode instead of a `drafts` table: edits save instantly, the signed-in owner previews them with **Shiko**, and **Publiko** revalidates the static pages for everyone.
- **Interface text** (buttons, labels, messages) is also editable, in Admin > Tekstet e butonave.
- **Local development** uses embedded Postgres (PGlite) when `DATABASE_URL` is empty, so no database server is needed.
- **Fonts:** Fraunces 400 (display, `font-display: optional` so the headline paints at once) and Inter (text). The Latin subset covers every Albanian letter.
- **Accent colour** on buttons is `#B9502A`, a slightly darker alpenglow than `#D9653B`, because white text on `#D9653B` is only 3.6:1 (fails WCAG AA). `#D9653B` is kept for the summit flag and the Everest dot.
- The header's Reserve button is navy, so the accent "Reserve a table" in the hero stays the only accent element on screen (Von Restorff).
