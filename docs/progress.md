# Progress

## Port of the reference site (2026-12-16)
Done: backend on Postgres and Blob, frontend, colors, logo, fonts, texts, fixes, prices, ratings, backups,
documents, Vercel preview. All 19 test files pass. Checked in the browser: every page at 375 px, every
admin action, a 105 MB video uploaded straight to Blob and converted on Vercel in 32 s, the daily job
started by hand, its backup restored into an empty database. Lighthouse mobile performance 97 to 100.

Live since 2026-12-16 on seven-summits-lounge.vercel.app (merged into main). Checked there: pages, 404, admin login page,
daily job (by hand, and by itself on 2026-12-17 at 03:30 UTC), Lighthouse mobile home page 99/98/100/100. The way back is the tag v1-custom-design.

Not done
- The owners' content and confirmations: MISSING_CONTENT.md.
- A custom domain with www redirect; then change SITE_URL. Photo processing on Vercel and the admin login on the live site are still untested.
- The owner changes the admin password in Settings after the first login.
