# MISSING CONTENT: what the owner must send or confirm

Nothing below is invented on the site. Each open item is a `[PLACEHOLDER: ...]` in the admin (or simply hidden) until filled, and the admin overview ("Çfarë mungon ende") lists them live.

## Launch checklist: confirm with owner (v3, values in lib/facts.ts)
- [ ] Street number: site uses "Bukureshes, nr. 9" (Google, Restaurant Guru, Tourist.com). TripAdvisor says 101.
- [ ] Closing time: site uses 23:30 (Google, Restaurant Guru, Tourist.com, TripAdvisor). Instagram bio says 23:00.
- [ ] WhatsApp on +383 49 947 666: then set `whatsappEnabled: true` in lib/facts.ts.
- [ ] Guinness record (father and daughter): not on guinnessworldrecords.com, so not published.
- [ ] Menu items, prices and allergens: imported hidden with [CHECK]; owner removes [CHECK], adds prices, checks allergens, turns on.
- Questions ready to send in Albanian: docs/owner-questions.md

## To confirm with the owner
- [ ] Address: Google says "Bukureshes, nr. 9", TripAdvisor says "Bukureshes 101". The site uses Google's.
- [ ] Email arianitnikqi@gmail.com: OK to show publicly? Hidden for now (toggle in Admin > Kontakti dhe adresa).
- [ ] Real opening hours. The site uses the Instagram bio: Mon-Sat 07:00-23:00, Sun 08:00-23:00. Google shows closing at 23:30.
- [ ] Drive-through and no-contact delivery (listed on Google): really offered? Not shown on the site.
- [ ] Exact wording of the Seven Summits story with Arianit and Mrika (short version on the homepage, full text on /story).
- [ ] The year each of the seven peaks was climbed (only the final date, 15 August 2019, is known). Years are hidden until filled.
- [ ] URL of the Mrika Seven Summits tours website (footer link appears when filled).
- [ ] WhatsApp and Viber numbers (buttons appear when filled).
- [ ] Email address that should receive new reservation notifications.
- [ ] Privacy Policy and Terms: owner (and ideally a lawyer) to review. Drafted for Kosovo Law No. 06/L-082 and GDPR practice. Not legal advice.
- [ ] Albanian copy check by a native speaker (Eros), all pages and the admin.

## To send
- [ ] Vector logo (SVG, AI or PDF). The site uses an interim mark drawn after the logo; favicons are generated from it (`node scripts/make-icons.mjs`).
- [ ] Real photos: terrace, river, interior, winter, food, team, climbing equipment on the walls. Hero and gallery show neutral "photo coming" frames until then.
- [ ] Expedition photos, including Mrika at a summit (the "peak" moment of the page).
- [ ] Optional hero video: real footage, MP4 and/or WebM, under 3 MB.
- [ ] Full menu with prices (photos or PDF), with vegetarian, vegan, spicy and pork info. The menu page says "menu on its way" until items exist.
- [ ] The 6 signature dishes for the homepage.
- [ ] Tags for "Find your table": for each item, when it is served (morning, lunch, evening) and light, filling or drink. The flow stays hidden until items are tagged.
- [ ] Upcoming events (date, title, poster), e.g. "Peak Beats" nights. The section is hidden while there are none.
- [ ] TripAdvisor page URL, so the two TripAdvisor reviews and the TripAdvisor rating can link to their source (they show without a link until then).
- [ ] Permission to use photos from Instagram and the Google listing.

## Technical (Eros)
- [ ] Custom domain name; connect it on Vercel with HTTPS and the www redirect, then set `SITE_URL`.
- [ ] Resend account and API key (`RESEND_API_KEY`, `RESEND_FROM` on a verified domain). Without it, reservations still arrive in Admin > Rezervimet, but no email is sent.
- [ ] Give the owner the admin email and password, and ask them to change the password in Admin > Llogaria.

## For the owner's information (not shown on the site)
- Some reviews say breakfast portions felt small.
