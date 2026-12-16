# Issues

## Port (2026-12-16)
- OPEN: `npm audit` in backend lists 4 "high" findings from zod, pulled in by a Vercel package, and multer 1.x is deprecated (local uploads only; on Vercel files go through Blob).
- OPEN: the CSP in vercel.json names the public Blob store. Production needs the same store connected, or the address changed.
- FIXED: Rollup 4.71 is blocked by Windows Application Control on this PC; the lockfile keeps 4.61.1.

Everything below is from the earlier custom site.

- OPEN: Instagram and Google Maps media need a login. Claude in Chrome was not connected on 29 Nov. Blocks real photos, video and menu.
- OPEN: Migration 003 changes production data when v3-redesign is merged (hides reviews and categories, sets street and closing time, hero line, peak years). Merge only with the user's OK.
- OPEN: The hero poster from a clip is assumed 16:9 (Sections.tsx). Fine for horizontal clips; revisit if a vertical hero clip is used.
- OPEN: scripts/media.mjs copies originals into public/, so they are publicly reachable. Confirm with the owner before committing originals.
- FIXED: reviewer findings on v3 (idempotent menu insert, admin WhatsApp number, .ics in UTC with a real DTSTAMP, past ?date= check, JSDoc placement).

## v6 (2026-11-30)
- interior-wood-bar.jpg and interior-wood-detail.jpg were the same file; home showed it twice since v5. Fixed: duplicate moved to assets/photos/duplicates (ignored), removed from the manifest.
- Old `.card` rules in site.css (unused MenuPreview) leaked a 16px gap into the new shared Card. Fixed by scoping them to `.cards .card`.
- Home Lighthouse fell to 70-88 when cards loaded 640px pipeline files; fixed by sending card photos through next/image (384px on phones) and content-visibility on below-fold home sections. Home is still borderline (89-90).
- Open: home performance sits right at 90; sharper, lighter original photos would give headroom.

- 2026-11-30 (v7): Lighthouse scores swing with machine load (benchmarkIndex 1290 vs 1800 gave 75 vs 91 on the same build). Check r.environment.benchmarkIndex before trusting a run.
- 2026-11-30 (v7): axe reads the page background under content-visibility sections; light cards inside navy sections need their background stated on the text element itself.
- 2026-11-30 (v7): Open: summit photos (summit-<slug>) missing, so all 7 climb cards are navy. WhatsApp still off until confirmed.

## v10
- Local screenshots differ slightly from production in images and text antialiasing (local sharp vs Vercel image optimizer). Compare preview against production instead.
- document.body.innerText skips content-visibility:auto sections; check section textContent in browser tests.
- Fixed (also in v7): "Rezervo" / #reserve jumps stopped short. Smooth scroll passes the climb, the lazy pin loads mid-scroll and adds ~4,000 px above the target. ClimbStage now realigns to the hash once the pin exists (only within 3 s of the jump).
