# Seven Summits Lounge: notes for next time

- Start with docs/progress.md, docs/decisions.md, docs/issues.md, then README.md.
- This is a port of the owner's reference restaurant site (outside the repo, folder `reference-*`, never change it). Keep layout and behaviour the same; the list of allowed differences is in docs/decisions.md. Never write the reference's name, texts or data in this repo.
- The earlier custom site is kept in the tag v1-custom-design. The old Neon database `seven-summits-db` still holds reservations: never export or delete it without asking.
- Production deploys from `main`: never merge or deploy there without the user's OK.
- Never invent facts, dishes or prices. Unknown means [PLACEHOLDER] plus a line in MISSING_CONTENT.md.
- Rules for texts: no em dashes, no emoji, no pill buttons, no purple, no fake reviews.
- Files: the database keeps `/uploads/...`; backend/storage.js decides between disk (local) and Blob (Vercel). Vercel refuses bodies over 4.5 MB, so the browser uploads straight to the private store (frontend/src/api.js, backend/upload.js).
- Nothing runs between requests on Vercel: background work needs waitUntil and must be resumable (backend/video-queue.js).
- backend/database.js is an async layer over pg; every `.get/.all/.run` needs `await`.
- Tests: `npm run db:local` in the background, then `npm test` (3 minutes). Each test makes its own database.
- Windows on this PC blocks Rollup 4.71: install the frontend with `npm ci`, keep the lockfile's 4.61.1.
- A new public Blob store needs its address in vercel.json (Content-Security-Policy).
- `rm -rf` is blocked by permissions. Very long shell commands fail on Windows: write a script file first.
- Git Bash rewrites "/menu"-style arguments into Windows paths: prefix MSYS_NO_PATHCONV=1.
- Lighthouse varies run to run: measure 3 times, with nothing else running.
