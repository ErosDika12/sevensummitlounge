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
