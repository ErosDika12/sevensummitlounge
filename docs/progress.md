# Progress: port of the reference site

Done
- Backend on Postgres and Vercel Blob, own seed data, tests adapted (commit 01ae3ba).
- Frontend ported: colors, logo, favicon, font, texts, uploads straight to Blob, map and WhatsApp
  from the admin, not-found page, price field, ratings block, homepage video list in Ballina.
- The site builds; scripts/test-home-content.js passes (24 checks).

Not done
- CSS additions: full-width navy footer, ratings block, price, not-found page, empty frames,
  .hours { white-space: pre-line }, focus outlines on navy, orange underline on text links.
- Run every test (node scripts/run-tests.mjs), then add the check "9 guesses at once, 5 checked".
- Nothing of the new frontend has been looked at in a browser yet. The Blob upload code is untested.
- Parent .claude/launch.json must point to port 4000.
- vercel.json, Preview env vars (ADMIN_PASSWORD, ADMIN_SECRET, CRON_SECRET), preview deploy,
  100 MB video, cron by hand, restore to a test database, Lighthouse, 375px, side-by-side table.
- README.md, BACKUPS.md, MISSING_CONTENT.md, decisions.md, issues.md, CLAUDE.md (still v1 notes).

Notes
- Windows Application Control blocks Rollup 4.71.1 on this PC. frontend/package-lock.json keeps
  4.61.1, which is allowed: install with `npm ci`, do not update Rollup here.
