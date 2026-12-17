# Decisions

- 2026-11-29: Reviews are shown only as links to the official Google and TripAdvisor pages. The four retyped quotes are hidden (reviews.visible = false), not deleted. User rule.
- 2026-11-29: Rating figures are not shown (counts change; user did not OK them). Only links.
- 2026-11-29: Unconfirmed street number and closing time live in lib/facts.ts with the majority value (nr. 9, 23:30); written to the DB once by migration 003, then editable in the admin.
- 2026-11-29: WhatsApp is behind FACTS.whatsappEnabled (off). When on, the admin WhatsApp number wins over the default in lib/facts.ts.
- 2026-11-29: Guinness record not published: no record page found on guinnessworldrecords.com. Asked the owner.
- 2026-11-29: Researched dish names imported hidden, no prices, "[CHECK]" in the name, with draft allergens. All categories hidden. The public menu appears only when a visible category has a visible item; until then one line with the phone number.
- 2026-11-29: Preview deployments share the production DATABASE_URL, so the v3 preview is deployed with PREVIEW_DB=pglite (throwaway embedded DB per instance). Admin edits on that preview are not persistent.
- 2026-11-29: Photos go through `npm run media` (scripts/media.mjs): originals copied untouched, web versions only resized down, lightly normalised and sharpened. No upscaling. ffmpeg-static (dev only) for clips.
- 2026-11-29: Climb order and years from Wikipedia; the last summit was Carstensz Pyramid (15 Aug 2019), not Everest.

- 2026-11-29: v5 uses option B (Fraunces + Lora, espresso and candle amber). Fraunces loaded at one weight without SOFT/opsz axes (118 KB file hurt LCP).
- 2026-11-29: "Sonte: muzikë live" hero line not built until the owners confirm the Friday time; music goes in as a ritual in Ofertat.

- 2026-11-30: v7 "evening lounge": navy #14213A base, beige #EFE6D6 light sections, summit orange #E8622C. White on orange measured 3.38:1 (fails), so every orange fill carries navy text (4.75:1); orange text on beige uses #A8401A (4.97:1).
- 2026-11-30: v7 fonts: Barlow Condensed 600/700 (headings, display optional) + Barlow 400/600 (body). One family, no serif.
- 2026-11-30: React Bits RotatingText and CircularText both need `motion`. Not installed: the hero word is CSS-only and the badge is one rotating SVG, so the site ships one animation library (GSAP), and only where needed.
- 2026-11-30: GSAP is imported dynamically (IntersectionObserver) in the climb and the poster carousel, so it never loads on first paint or with reduced motion. Cleanup with gsap.context().revert() instead of useGSAP(), because useGSAP needs a static gsap import.
- 2026-11-30: Split headings and card stagger use IntersectionObserver + CSS transitions (components/MotionReveal.tsx), not GSAP.
- 2026-11-30: The climb shows the static ordered list by default; CSS swaps in the pinned stage only for `.js` + prefers-reduced-motion: no-preference, so nothing jumps when JS arrives.
- 2026-11-30: /story's old line chart (Peaks) removed: the climb shows the same data. The expedition-wall photo is the climb's opening card; all 7 summit cards are navy until summit-<slug> photos arrive.
- 2026-11-30: Home: booking form moved into Visit us (#reserve kept). The booking photo now sits in the terrace gallery (candlelit dinner, coffee, cocktail); food-omelette left out.
- 2026-11-30: Home below-the-fold sections wrapped in <Suspense> so React hydrates them in separate short tasks (home TBT ~550 ms to ~300 ms).
- 2026-11-30: Climb line: no vector-effect non-scaling-stroke, or the dash length is measured in screen pixels and the line runs ahead of the peaks on phones.

## v10 (2026-12-05)
- Admin, database, uploads and booking form removed. Content lives in content/*.json, edited by hand and deployed by git push.
- lib/content.ts keeps the old SiteData shape (generated ids, price in cents) so no page component had to change.
- Dish rule (isDishShown): visible AND allergensConfirmed AND name without [CHECK]. Sold-out and price-less dishes still show.
- Prices in menu.json are euros (8.5), not cents, for hand editing.
- WhatsApp switch moved from lib/facts.ts to content/site.json (whatsappEnabled), read only in server components.
- Privacy/terms rewritten for a site with no forms; the 90-day retention section was removed rather than guessed.
- Reservations, admins and rate limits were not exported; they stay in the untouched Neon database.

## Port of the reference site (2026-12-16, branch the port branch)
Everything above describes the earlier custom site (tag v1-custom-design) and no longer applies.
Allowed differences from the reference:
- Storage: SQLite on a disk became Postgres (Neon); local files became two Vercel Blob stores. Same tables and columns.
- Originals, raw videos and backups are in a private store, so nobody can open them by guessing an address.
- Backups: once a day to the private store, newest 30 kept, restore script.
- The one-time script that rebuilt an old photo library was left out: this site starts without photos.
- Optional price per menu item, small ratings block, both edited in the admin and hidden when empty.
- Fixed: favicon, not-found page with status 404, location for directions, map and WhatsApp from the admin, homepage video choice, Settings link, 12-character rule in the form, empty gallery text.
- Where no homepage video, gallery photo or story photo exists yet, the site shows no frame (2026-12-17, owner request). The area appears by itself after an upload.
- Security: login attempts are counted before the password check; unknown emails take as long as known ones; a deleted admin is not created again by the activity log.
- Heading font Laila Bold (SIL Open Font License), self-hosted. Colors by role in COLORS.md.
- Menu categories are Mëngjesi, Dreka, Darka and Pijet, with one [PLACEHOLDER] item each.
