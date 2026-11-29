# Progress: v3 redesign

Brief: user's 5-phase Omega brief (29 Nov 2026). Plan approved with 4 changes. Branch `v3-redesign`, preview only.

## Done when (status)
1. docs/research.md with sources: DONE
2. Owner media in public/media/originals + docs/media.md: BLOCKED (Instagram/Google need login). Pipeline ready: `npm run media`.
3. docs/shotlist.md: DONE
4. Audit + plan: DONE (docs/plan-v3.md), approved.
5. User OK: DONE
6. Branch + preview, no production deploy: DONE (preview uses PREVIEW_DB=pglite, production data untouched, verified)
7. Lighthouse mobile 90+: preview / 95, /menu 98, /story 96, /privacy 95, /en/terms 95, /en 82-96 across 4 runs (TBT variance). A11y 100, Best practices 100 everywhere. SEO 58 on previews = Vercel noindex header (100 on production).
8. Facts match docs/research.md: unconfirmed ones in lib/facts.ts and MISSING_CONTENT.md launch checklist.
9. Reviews only as official links: DONE
10. docs/owner-questions.md (Albanian): DONE

## Built (commit ad878ae)
- lib/facts.ts: street nr. 9, closing 23:30, WhatsApp flag (off).
- Migration 003 (db/v3.ts): allergens column; 19 researched dishes hidden with [CHECK] and draft allergens; categories hidden; climb order and years; reviews hidden; TripAdvisor URL; street, closing, hero line.
- Menu gate: menu shows only when a visible category has visible items; otherwise a phone line. Allergens on public items; allergen checkboxes in admin.
- Reviews section: links to Google and TripAdvisor only.
- Mobile action bar: Call + Directions (WhatsApp behind flag). Directions button and location note in contact block.
- Photo slots (solid colour, blur preview once photos exist), captioned gallery sets, hero/story read processed photos; scripts/media.mjs.
- Events: add to calendar (.ics, UTC) and book for this night (?date= prefill).
- JSON-LD sameAs adds TripAdvisor. Peak profile caption names the climb order.

## Verified
- tsc, eslint clean; build passes; API e2e 40/40 locally.
- Preview: all pages 200, reservation write works, production still shows old data.
