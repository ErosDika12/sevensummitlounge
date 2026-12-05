# Progress: v4 redesign (Dishoom / Rechabite patterns), branch v3-redesign

Status: PLAN, waiting for OK. Previous v3 work is merged and live (see git log).

## Done when
1. Home in this order, each section hidden when it has no real content: Hero, Story, Spaces, Menu (or phone line), Rituals, Seasonal, Events, Reserve/contact, Footer.
2. Hero: muted loop + photo fallback (solid placeholder labelled until files land), one Albanian line, "Shiko menynë" + "Na telefono", live "Hapur tani, mbyll në 23:30" from lib/facts.ts.
3. /story: 7-summit timeline (peak, height, date from docs/research.md), one photo slot per summit (summit-*), Dishoom-style captions (LART:, DJATHTAS:).
4. Spaces: glass terrace, riverside, interior (the three confirmed in research), big photo, uppercase name, 1-2 lines, faint repeated venue name behind.
5. Menu switcher by admin category, big photos, prices, allergen tags on every dish; same hidden rules.
6. Rituals + Seasonal: new admin "Ofertat" screen; blocks hidden when empty. Nothing invented.
7. Events: type tag, date, time, Rezervo + Add to calendar, upcoming only.
8. Footer: address, hours, phone, map, Instagram, privacy/terms.
9. Admin: max 5 main items, phone friendly, Albanian.
10. 375/768/1440 no overflow, 0 console errors, Lighthouse mobile 90+ (3 runs each), no em dashes, no pill buttons.
11. Preview link + mobile screenshot of every section. No production deploy.

## Tasks
| # | Task | Status |
|---|---|---|
| 1 | Fonts, palette, tokens, buttons | pending |
| 2 | Hero (video/photo/placeholder, live status) | pending |
| 3 | Story teaser + /story timeline with captions | pending |
| 4 | Spaces section (settings-driven, editable) | pending |
| 5 | Menu switcher redesign | pending |
| 6 | Migration 004: rituals table, seasonal setting, event type tag, spaces setting | pending |
| 7 | Admin: 5 main items + Ofertat screen + event tag + spaces editor | pending |
| 8 | Footer cleanup | pending |
| 9 | media.mjs: add summit- and event- slots; run when files land | pending |
| 10 | Test, Lighthouse, screenshots, preview | pending |

## v4 status (2026-11-29)
- Branch v4-redesign pushed, preview only. Not merged (merge runs migration 004 on production: ask first).
- Checks: 27 page/width combos clean (local + preview), e2e 40/40, v4 admin API tests pass, a11y 100.
- Lighthouse mobile home on preview: 90/92/90, /en 87/93/91 (borderline, LCP ~3 s from upscaled hero photo).
- Empty slots: riverside photo, summit photos (7), hero video.

## v5 cozy (2026-11-29), branch v5-cozy, preview only
- Owner picked option B: Fraunces (one weight) + Lora, espresso/amber/menu paper, no teal sections, no background lettering.
- Home order: hero, food, place, mosaic, story, team, events (poster slider, rituals, chalkboard), booking, find us.
- Nav: Menyja, Historia, Ngjarjet, Kontakt + Rezervo always visible; phone bar Telefono/Udhëzime/Rezervo.
- Menu: printed-card look, gluten-free tag, photo lightbox. Team table (migration 005) + admin "Ekipi" under "Më shumë".
- Checks: 27 page/width combos clean; tester PASS on slider, lightbox, map, drawer, team, admin; Lighthouse local mobile home 91-92, /menu 93, /story 93, a11y 100.
- Not merged. Merge runs migration 005 (team table) on production: ask first.
- Waiting on owners: Friday live-music time (hero line stays off), team photos and text, photos in docs/shotlist-v2.md.

## v6 grid (2026-11-30), branch v6-grid, preview only
Done when:
- [x] One Card component used by food, spaces, team, events and /menu; same ratio (per approved plan), padding, title and caption style.
- [x] Every photo in a section has the same size; object-fit cover with a per-photo focus point; no dish cut off.
- [x] Gaps and section spacing match docs/menata-grid.md at 375/768/1440.
- [x] Home sections show only full rows; /menu shows every dish, last card same size, left aligned.
- [x] No photo used twice on any page (checked by script).
- [x] Header: logo, SQ/EN, menu button only; Rezervo in the bottom bar.
- [x] No text, data or admin changes.
- [x] Tester: side-by-side screenshots with Menata at 375/768/1440, differences listed and fixed.
- [x] Reviewer checklist PASS; house design rules respected.
- [x] No console errors, no sideways scroll. Lighthouse mobile: home 89-90 (borderline), /en 91-92, /menu 95, /story 89-96, /privacy 93, a11y 100.
Tasks: 1 measure Menata (done) 2 plan (docs/grid-plan.md, waiting for OK) 3 Card + tokens 4 home sections 5 /menu 6 header 7 verify.

Status: built and verified on preview, not merged (no migrations in v6).

## v7-evening (branch v7-evening, preview only)
- [x] Step 1: tokens, fonts, hero rotating word, pinned summit climb (home + /story). Frames sent, OK from owner.
- [x] Order: hero, marquee, food, climb, terrace & river, (team), marquee, events, visit us (+ booking), footer.
- [x] Marquee, split headings, card stagger, GSAP swipeable poster carousel (5 s, pauses on touch/hover/focus).
- [x] Logo, favicons, OG image and manifest recoloured.
- [x] Tester matrix 375/768/1440, motion on/off: 10/10 PASS (no console errors, no overflow, order, rotating word, climb 01-07 with real heights, reduced-motion static timeline, carousel next/auto/swipe/dialog, split headings, navy text on orange, drawer).
- [x] Lighthouse mobile on preview (quiet machine, benchmark ~1750): home 88/91/91, /en 91/94, /menu 97, /privacy 96; a11y 100, best practices 100.
- [x] Preview pushed; climb scroll recording in screenshots/v7-climb-scroll.mp4.
Status: merged to main 2026-11-30 (fast-forward to ebcf3d6); production checked: 8 pages 200, 27 page/width combos clean, climb pins with no console errors.

## v10-no-admin (branch v10-no-admin, from main/v7, preview only)
- [x] Step 1: production data exported read-only (read-only transaction) to content/menu.json, events.json, site.json. Owner OK.
- [x] Step 2: delete list approved.
- [x] Step 3: 36 admin/auth/db/booking files deleted; 7 packages removed; site reads only content/*.json; booking = Telefono + WhatsApp (off); /admin and old API URLs 404.
- [x] Filters tested with a temporary build: ready dish shows with price, [CHECK] dish hidden even when switched on; past event hidden, upcoming shown.
- [x] Step 4: type check, lint, build pass. Tester: 10 pages x 375/768/1440, 0 console errors, no overflow, no forms or admin links, old admin URLs 404. Found the #reserve jump bug (also in v7), fixed and rechecked.
- [x] Home preview vs production screenshots: same except the booking card (form replaced) and the footer moving up; leftover pixel noise only in opacity-0.9 text.
- [x] Lighthouse mobile on preview (noisy machine, bench 1260-1790): /menu 95, /story 90, /privacy 99, /terms 96; home 73-89 and /en 84, same range as production v7 measured alongside (80-82). a11y 100, best practices 100. SEO 61 on preview only (Vercel noindex), production 100.
Status: merged to main 2026-12-05 (fast-forward to 424a8d4). Production checked: 7 pages 200, /admin and old API URLs 404, 21 page/width combos with 0 console errors and no overflow, Rezervo jump lands on the card. Owner to delete the old env vars in Vercel.
