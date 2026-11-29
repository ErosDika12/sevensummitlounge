# Issues

- OPEN: Instagram and Google Maps media need a login. Claude in Chrome was not connected on 29 Nov. Blocks real photos, video and menu.
- OPEN: Migration 003 changes production data when v3-redesign is merged (hides reviews and categories, sets street and closing time, hero line, peak years). Merge only with the user's OK.
- OPEN: The hero poster from a clip is assumed 16:9 (Sections.tsx). Fine for horizontal clips; revisit if a vertical hero clip is used.
- OPEN: scripts/media.mjs copies originals into public/, so they are publicly reachable. Confirm with the owner before committing originals.
- FIXED: reviewer findings on v3 (idempotent menu insert, admin WhatsApp number, .ics in UTC with a real DTSTAMP, past ?date= check, JSDoc placement).
