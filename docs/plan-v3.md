> Note (v10, December 2026): the admin, database and booking form described below were removed. Content now lives in content/*.json; see README.md.

# Redesign plan v3 (for approval)

Audit: screenshots of the live site in `../screenshots/after` (mobile 375 and desktop 1440, 9 sections each). Live home Lighthouse mobile 88-91.

## What the audit shows
- Good: bilingual, admin-editable, fast pages, real terrain contours, peak profile, reservation form, open-now badge.
- Weak: no photos (grey frames), no menu, no direct Call/WhatsApp/Directions on mobile, retyped review quotes (now against the rules), peak years missing, home perf under 90 on some runs.

## Changes
1. **Reviews:** remove the four retyped quotes and the pull quote. Replace with one block: Google 4.9 and TripAdvisor 5.0 shown as links to the official pages ("Read reviews on Google / TripAdvisor"). The rating figures stay only if you OK them, since counts change; otherwise just the links.
2. **Mobile action bar** (sticky at the bottom below 768 px): Call (tel:+38349947666), WhatsApp (wa.me with a prefilled message in the page language, shown once the owner confirms the number), Directions (Google Maps). Desktop: Book + Call in the header.
3. **Find us section:** address, coordinates, map, Directions button, walking note from the centre and from Rugova, hours split clearly. Address and hours keep the "confirm with owner" flag in the admin until checked.
4. **Story:** add the real peak dates and order (Kilimanjaro 2018 to Carstensz Pyramid 15 Aug 2019), clarify the last summit was Carstensz Pyramid, add the 2025 Guinness record with source. Profile chart shows the years.
5. **Menu:** import the researched dish names into the admin as hidden, no prices, flagged "confirm". The menu page keeps "menu on its way" until the owner turns items on. Allergen tags added to items (the main complaint in reviews).
6. **Events:** upcoming only, with add-to-calendar (.ics) and "reserve for this night".
7. **Hero:** real photo or 8 s river loop as soon as media arrives; until then the current typographic hero with the terrain contours, a specific line: "Restaurant and lounge on the Lumbardhi, Peja. Breakfast to late." (Albanian first).
8. **Gallery:** captioned sets (Terrace, Interior, Food, Evenings), hidden until photos exist.
9. **Performance:** cut home hydration (move AltitudeIndicator and below-fold widgets to lighter client islands, drop the duplicated inline CSS), target 90+ on every run.
10. **SEO:** JSON-LD already present; add telephone, geo, menu URL and acceptsReservations; keep sitemap and OG image.

## Design system (kept)
Fraunces headings, Inter body; navy / snow / warm wood / summit-flag red; 8 px spacing scale; square buttons; fade-ins only.

## Needs from you or the owners
Instagram sign-in in Claude in Chrome (or the files), street number, hours, WhatsApp number, menu with prices, logo. Without media the site stays typographic.

## Not doing
No AI imagery, no upscaling, no retyped reviews, no production deploy without asking. Build happens on branch `v3-redesign` with a preview link.
