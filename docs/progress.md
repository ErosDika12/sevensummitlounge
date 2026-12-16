# Progress

## Port of the reference site (2026-12-16)
Done: backend on Postgres and Blob, frontend, colors, logo, fonts, texts, fixes, prices, ratings, backups,
documents, Vercel preview. All 19 test files pass. Checked in the browser: every page at 375 px, every
admin action, a 105 MB video uploaded straight to Blob and converted on Vercel in 32 s, the daily job
started by hand, its backup restored into an empty database. Lighthouse mobile performance 97 to 100.

Not done
- The owners' content and confirmations: MISSING_CONTENT.md.
- Production: connect the new database and both Blob stores, set the variables, merge, domain. Needs the user's OK.
- The admin login on the preview itself was not used by Claude; the user tries it once.
