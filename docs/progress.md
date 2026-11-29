# Progress: redesign to a top Kosovo restaurant site

Brief: user's 5-phase Omega brief (29 Nov 2026). Stop after Phase 3 for the user's OK.

## Done when (checkable)
1. docs/research.md exists; every fact has a source link; menu items marked confirmed/unconfirmed; review themes summarised, not quoted.
2. Only owner-posted media in public/media/originals/, each logged in docs/media.md with source link. Web versions (WebP/AVIF, multi-size; MP4 + poster) generated; originals untouched.
3. docs/shotlist.md lists exact photos/videos to request.
4. Audit screenshots (375 / 1440) of the current site saved; redesign plan written in docs/plan-v3.md.
5. User says OK. (Phases 4 and 5 start only after this.)
6. Build on branch, preview link only, no production deploy without asking.
7. Lighthouse mobile 90+ on every page; no console errors; 375/768/1440 checked; all tel/WhatsApp/map links work.
8. Every fact on the site matches docs/research.md.
9. Reviews: only via official Google/TripAdvisor link, no retyped review text (change from current site, which quotes four).

## Tasks
| # | Task | Owner | Status |
|---|---|---|---|
| 1 | Research: Google Maps + TripAdvisor (facts, hours, review themes) | researcher (web) | done (Maps/TA pages blocked, aggregators used) |
| 2 | Research: Instagram/Facebook/TikTok (menu, events, brand, media list) | me, Claude in Chrome | BLOCKED: Chrome extension not connected, IG needs login |
| 3 | Research: news/tourism mentions of the place and Peja | researcher (web) | done |
| 4 | Research: 3 top restaurant sites, ideas only | researcher (web) | done |
| 5 | Media download + processing + docs/media.md | me | BLOCKED (same as 2) |
| 6 | docs/shotlist.md | me | done |
| 7 | Audit screenshots + docs/plan-v3.md | me | done, waiting for OK |

## Baseline (before)
- Production home Lighthouse mobile: 88 / 89 / 91 (TBT 280-360 ms, LCP 2.6-2.8 s, CLS 0).
