@AGENTS.md

# Seven Summits Lounge: notes for next time

- Start with docs/progress.md, docs/decisions.md, docs/issues.md, docs/research.md.
- Preview and Production share one Neon DATABASE_URL. Preview deployments set PREVIEW_DB=pglite (throwaway embedded DB) so migrations on a branch never touch production data. Never remove that env var. Merging to main runs new migrations on production: ask first.
- Unconfirmed facts live in lib/facts.ts; the owner checklist is MISSING_CONTENT.md; questions to send are docs/owner-questions.md.
- Reviews: never retype review text. Only links to the official pages.
- Photos: drop in assets/photos/raw named by slot (hero-, terrace-, interior-, food-, drinks-, evenings-, story-, team-), clips in assets/video, then `npm run media`. No upscaling, no generated images.
- Instagram and Google Maps need a login; use Claude in Chrome (user's session) or ask the user for files.
- `rm -rf` is blocked by permissions; avoid deletes. Escaping in heredoc/node -e scripts gets mangled: use Edit for code with regex or backslashes.
- Lighthouse home TBT varies run to run (82-96); measure 3 times, alone, never while other heavy jobs run.
- v4 photo slots: hero-, terrace-, riverside-, interior-, food-, summit-<slug> (slugs in lib/climb.ts), event-. Spelling: TARACA (one R).
- Screenshot script must force content-visibility:visible and a static header, or sections render blank/overlapped.
- Git Bash rewrites "/menu"-style args into Windows paths: prefix MSYS_NO_PATHCONV=1 when passing URL paths to scripts.
- Local `next start` does not serve files uploaded after the build (public/uploads 404); on Vercel uploads go to Blob, so this is local only.
- Photo layouts use the shared components/Card.tsx (4/5, Menata values in docs/menata-grid.md). Focus points live in lib/photo-focus.ts. Check duplicates with a checksum before adding photos (two raw files were identical once).
- Class names are global: a new component class can collide with old CSS (the legacy `.card` did). grep site.css before naming.
- v7 motion: GSAP only via dynamic import (climb, poster carousel); no `motion` package. Pinned ScrollTrigger needs memoised deps or a re-render rebuilds the pin. Never put content-visibility on the pinned climb.
- Lighthouse: compare runs only at similar environment.benchmarkIndex (~1750 here); stop the local preview server first. Each Vercel preview needs its own share link/cookie.
- Below-the-fold home sections sit in <Suspense> for chunked hydration; keep new heavy client sections inside one.
