> Note (v10, December 2026): the admin, database and booking form described below were removed. Content now lives in content/*.json; see README.md.

# MASTER PROMPT: Seven Summits Lounge website (Peja, Kosovo)

You are building a production website plus an admin editor for **Seven Summits Lounge**, a restaurant, cafe and lounge bar in Peja (Pejë), Kosovo. The client's brand comes from the **Mrika Seven Summits** project. Read this whole file before writing any code. When this file conflicts with your own habits, this file wins.

---

## 0. How to work

1. First, inspect the folder `/reference-menata` (the Taverna Menata website I built before). Study its architecture: stack, folder structure, how content is stored, how the admin page edits the site, auth, image uploads, deployment on Vercel. **Reuse the architecture and the admin-editor pattern. Do not reuse its visual design, layout, colors, fonts, copy or section order.** This site must not look like Menata.
2. Then write a short plan (`PLAN.md`): stack, data model, page list, component list, admin features. Wait for my OK before building.
3. Build in stages: data model and admin first, then public pages, then motion, then polish. Commit after each stage.
4. After each stage, run the build, run Lighthouse, check mobile at 375px, and fix every console error before moving on.
5. Never invent a fact. If something is missing (a price, a dish, an hour, a photo), leave a clearly marked placeholder in the admin data, list it in `MISSING_CONTENT.md`, and keep going.

---

## 1. HARD RULES (non-negotiable)

The site must not look vibe-coded or AI-generated. Break none of these:

**Never use**
- Purple gradients (or any purple/violet "AI startup" gradient)
- Pill-shaped buttons (fully rounded). Buttons use a small radius, 4 to 8px max
- Fake reviews, invented testimonials, or reviews paraphrased to sound better
- Fake metrics, fake customer counters, "10,000+ happy guests" style numbers, animated count-up counters
- Vague hero text ("Experience the extraordinary", "Where taste meets passion", "Elevate your dining"). Hero copy must say concretely what and where this place is
- Emoji as icons. Use a single consistent SVG icon set (for example Lucide or Phosphor, one weight only)
- Em dashes (the long dash character) anywhere in site copy, alt text, meta tags or admin UI. Use a period, comma, colon or a normal hyphen
- Over-the-top scroll animations (scroll-jacking, elements flying in from every side, parallax on everything, bouncing)
- Custom cursor animations, cursor trails, cursor followers
- AI slop photos: no AI-generated food, people, interiors or "stock-looking" generated images. Only real photos of the real venue, food and team
- AI slop copy: no filler adjectives, no "nestled", "culinary journey", "unforgettable experience", "delve", "elevate", "vibrant tapestry". Write short, specific, human sentences. When unsure, use the owners' own words or leave a placeholder for them
- A "Made with AI", "Built with v0/Lovable/Bolt" or similar tag, badge or meta generator line

**Every number shown on the site must be real, sourced and dated**, stored in the admin, for example: "4.9 on Google, 423 reviews (Nov 2026)". If a number can't be verified, don't show it.

**Every review shown must be a real review**, quoted exactly, with reviewer name (as shown publicly), platform and month. Stored in the admin so the owner can add/remove. Link to the source.

**Make no mistakes.** That means: no broken links, no 404s, no layout shifts, no console errors, no typos in Albanian or English, correct phone/address/hours everywhere, every form tested, every admin action tested. See the checklist in section 12.

---

## 2. LAUNCH BLOCKERS

Do not mark the project as ready to launch until ALL of these are done:

- [ ] Custom domain connected on Vercel (with HTTPS and www redirect)
- [ ] Favicon set: `favicon.ico`, `icon.svg`, `apple-touch-icon.png` (180x180), `site.webmanifest`, made from the real logo (white mountain line on navy)
- [ ] Any "Made with AI" / builder tag or generator meta removed
- [ ] Privacy Policy page (`/privacy`), covering: what the contact/reservation form collects, cookies/analytics used, how long data is kept, contact for data requests. Written for Kosovo (Law No. 06/L-082 on Protection of Personal Data) and GDPR-style best practice. Mark it for the owner to review; I am not a lawyer
- [ ] Terms and Conditions page (`/terms`), covering: reservations, cancellations, prices subject to change, allergens disclaimer, use of content
- [ ] Both pages linked in the footer, in Albanian and English
- [ ] Open Graph image, title and description per page
- [ ] Everything in section 12 passes

---

## 3. THE BUSINESS (verified research)

Use only these facts. Items marked **CONFIRM** must be checked with the owner before launch; put them in `MISSING_CONTENT.md`.

| Field | Value |
|---|---|
| Name | Seven Summits Lounge (the client also calls it "Mrika Seven Summits") |
| Type | Restaurant, cafe and lounge bar. Breakfast, lunch, dinner, drinks |
| Address | Bukureshes, nr. 9, 30000 Pejë, Kosovo (Plus code M75V+57 Peja). TripAdvisor lists "Bukureshes 101": use Google's address, **CONFIRM** |
| Coordinates | 42.6578923, 20.2932307 |
| Phone | +383 49 947 666 |
| Email | arianitnikqi@gmail.com (listed on TripAdvisor) **CONFIRM it should be public** |
| Instagram | @sevensummits.lounge (instagram.com/sevensummits.lounge) |
| Google Maps | https://www.google.com/maps/place/Seven+Summits+Lounge/@42.6578923,20.2932307,17z (place ID data `0x1352fd5c5113064b:0xb1e19772b6a55f46`; the same link is in their Instagram bio) |
| Hours (Instagram bio) | Monday to Saturday 07:00 to 23:00, Sunday 08:00 to 23:00. Google shows closing at 23:30. **CONFIRM** the real hours; make hours editable per day in admin |
| Price | EUR 5 to 10 per person (Google, reported by 127 people) |
| Services | Dine-in, terrace by the river, indoor seating (warm in winter), table service, reservations, card payments, serves alcohol, vegetarian friendly, vegan options on request. Google also lists drive-through and no-contact delivery: **CONFIRM** before showing |
| Languages | Staff speak English (many guests are hikers and tourists visiting Rugova) |
| Location vibe | Riverside, near the city centre, close to the Rugova Gorge |

**Ratings (show with source and date, editable in admin):**
- Google: 4.9 from 423 reviews (Nov 2026). Breakdown: 391 five-star, 19 four-star, 6 three-star, 6 one-star
- TripAdvisor: 5.0 from 61 reviews, 2026 Travelers' Choice, ranked among the top restaurants in Pejë (rank changes; don't hardcode the rank)

**The brand story (core of the site):**
The lounge is tied to the Mrika Seven Summits project of father and daughter **Arianit Nikçi** (lawyer and mountaineer) and **Mrika Nikçi** (mountaineer, former karate champion of Kosovo) from Peja. On 15 August 2019, at 17, Mrika became the youngest woman in the world to climb the Seven Summits, the highest peak on each continent, and she and Arianit became the first Albanians to do it. They also run a tour company of the same name offering hiking and adventure tours in the Balkans. Guests mention that the lounge displays climbing equipment used on the expeditions and that the owners and staff love to tell the story. The seven peaks: Kilimanjaro (5,895 m), Elbrus (5,642 m), Aconcagua (6,961 m), Denali (6,190 m), Vinson (4,892 m), Carstensz Pyramid (4,884 m), Everest (8,848 m).
**CONFIRM** the exact story wording with Arianit/Mrika. Ask for their own photos from the expeditions.

**Recurring themes in reviews (use to decide what to highlight, not as copy):**
- The story behind the name
- Riverside terrace and location
- Very friendly, attentive staff and owners (waiter Ditori is named in many reviews)
- Good food at low prices
- Peja draught beer on tap (rare in town)
- Breakfast: poached eggs with avocado, French toast, granola with Greek yogurt, llokuma
- Risotto (most-mentioned dish on Google), pizza, pasta arrabbiata (made vegan on request), chicken salad, chicken breast with rice and peppers, mushroom fried rice
- Strawberry mojito, cocktails, coffee, tea
- Small gestures: free baklava, free round with crisps, blankets for guests caught in rain
- Live music / DJ evenings (Instagram highlight "Peak Beats", Sept 2026 event poster)
- One recurring criticism: some breakfast portions felt small. (Don't show it, but the owner should know.)

**Real reviews you may quote (verbatim, keep exact spelling):**
- Ruben van S, Google, Oct 2026: "Awesome cafe with a great story! Peja draught beer is served here! Honestly thats quite unique here, most are from bottle. Food is also nice and cheap. Good service from Ditori"
- J, Google, Nov 2026: "Had a fabulous meal here whilst Hiking in the Rugova Valley. Ditori served us, his english was perfect and he really made our evening special. The food was fantastic and insanely cheap for the quality. If we'd stayed another night we would have gone back!"
- Heather P, TripAdvisor, May 2026: "Great lunch spot by the river. Vibrant but chilled atmosphere and super food. Love the underlying theme of the place - the owner came over and chatted and even insisted on treating me to a baklava on the house! A true Peja gem!"
- Brenda W, TripAdvisor, Dec 2025: "This is a favorite when visiting Peja. Good service and good. Great warm weather location along the river. Warm and toasty indoors in the winter. Staff speaks English if you need it."

Only these four are verified word for word. The admin must let the owner paste more real reviews (name, platform, date, link, text, rating).

**Menu:** not published online. The full menu with prices must come from the owner (photos or PDF in `/assets/menu`). Until then, build the menu system with categories (Breakfast, Starters, Salads, Pasta and Risotto, Pizza, Mains, Desserts, Coffee and Tea, Cocktails, Beer and Wine, Soft drinks) and leave items empty. **Never invent dishes or prices.**

**Photos:** use only real photos from `/assets/photos` (from the owner, their Instagram and their Google listing, with their permission). Logo: navy circle, thin white mountain-ridge line, "seven summits lounge" in lowercase. Ask for the vector logo file.

---

## 4. SITE STRUCTURE

Bilingual: **Albanian (default) and English**, toggle in the header, every string editable in admin in both languages. URLs: `/` and `/en`.

**Concept: "The Ascent".** The homepage is one climb: scrolling moves you up the mountain. A thin, quiet altitude indicator on the side shows progress (0 m at the top of the page, 8,848 m at the reservation section). It's a progress bar with a number, not a gimmick. Keep it subtle and hide it on mobile if it crowds the screen.

Homepage sections, in order:
1. **Hero (Base camp):** real photo or short real video of the terrace/river. Headline says what and where, for example: "Restaurant and lounge by the river in Peja." Sub-line: "Breakfast, lunch and evenings. Named after the climb to the highest peak on every continent." Two actions: Reserve a table (primary), See the menu (secondary). Shows today's hours and whether it's open now.
2. **The story:** Mrika and Arianit, the Seven Summits, the equipment on the walls. Real photos. Seven peaks as a simple horizontal timeline (name, height, year) in a clean list, not a map animation.
3. **Menu preview:** 6 signature items chosen by the owner in admin, then link to the full menu.
4. **Find your table (onboarding moment):** see section 6.
5. **The place:** terrace, interior, river, winter. Real photo gallery, simple grid, lightbox.
6. **Evenings:** music nights, events, editable list from admin (date, title, poster). Hidden automatically when there are no upcoming events.
7. **What guests say:** the real ratings with source and date, plus 3 to 6 real reviews with links.
8. **Summit (8,848 m) / Reserve:** reservation form, phone, WhatsApp/Viber link, map, address, hours. This is the peak and the end of the page; it must feel calm and rewarding (see Peak-End rule).
9. **Footer:** address, phone, hours, Instagram, link to Mrika Seven Summits tours (**CONFIRM URL**), Privacy, Terms, language switch, "Website by Eros Dika" (small, plain text).

Other pages: `/menu` (full menu with search and filters), `/story` (longer story, optional), `/privacy`, `/terms`, custom `404` that says you took a wrong trail and links home.

---

## 5. DESIGN REFERENCES (take the principle, never copy the look, logos, or assets)

| Area | Reference | What to take |
|---|---|---|
| Animation | Apple product pages | Calm, scroll-linked reveals of real photos; one idea per screen; ease-out curves; 200 to 500ms. Restraint: if an animation doesn't help understanding, delete it |
| Onboarding | Duolingo | One question per screen, big tap targets, instant friendly feedback, visible progress, a small reward at the end |
| UI | Linear | Precise spacing on a 4/8px grid, crisp 1px borders, tight alignment, fast keyboard-friendly UI, subtle hover states |
| Typography | Pentagram | Typography carries the design: one strong display face plus one text face, large confident headings, generous whitespace, strict hierarchy |
| Minimalism | Muji | Natural, honest materials feel; few colors; nothing decorative without purpose; plenty of empty space |
| Search | Airbnb | Menu search bar with instant results, category tabs with icons, filters (vegetarian, vegan, no pork, spicy, breakfast all day), clear empty state |
| Dashboard | Notion | Admin as clean blocks: sidebar with sections, inline editing, drag to reorder, autosave with a visible "Saved" state |
| Interactions | Stripe | Precise micro-interactions: buttons that respond on press, form fields that validate gently inline, smooth state changes, good loading skeletons |

**Fonts (suggestion, pick one pair and stay with it):** display: "Instrument Serif", "Fraunces" or a strong grotesk like "Neue Haas Grotesk"-style alternatives (e.g. "Inter Tight" for headings); text: "Inter" or "Geist". Must support Albanian characters (ë, ç). Self-host with `next/font` or equivalent.

---

## 6. ONBOARDING: "Find your table" (Duolingo-style, max 3 steps)

A short optional flow on the homepage and the menu page:
1. "When are you coming?" Morning / Lunch / Evening (shows if open at that time)
2. "What are you in the mood for?" Something light / Something filling / Just drinks
3. "Anything we should know?" Vegetarian / Vegan / No restrictions

Result: 3 real dishes/drinks from the admin menu that match the tags, plus a "Reserve for this time" button that pre-fills the reservation form. Small, tasteful reward on the result screen (for example a line drawing of a summit flag drawing itself once). Skippable at any step. If the menu has no tagged items yet, hide the flow.

---

## 7. UX LAWS (apply them, and document in `PLAN.md` where each is used)

- **Jakob's Law:** people expect restaurant sites to work like others they know. Keep standard patterns: logo top-left, menu/reserve top-right, phone tappable, hours and map in the footer, menu readable without downloading a PDF.
- **Hick's Law:** fewer choices, faster decisions. Max 5 items in the main nav (Menu, Story, Gallery, Events, Reserve). One primary action per screen. The onboarding shows max 3 options per step. Menu categories as tabs, not one endless list.
- **60-30-10 color rule:**
  - 60% base: warm off-white "snow" (around `#F5F2EC`) for backgrounds
  - 30% secondary: deep navy from the logo (around `#0E2A47`) for text, header, footer, dark sections
  - 10% accent: one warm "alpenglow" color (around `#D9653B`, burnt orange) used only for primary actions and key highlights
  - Plus neutrals (stone greys) for borders and muted text. No purple, no gradients except a very subtle photo overlay for text readability. Check all text contrast passes WCAG AA.
- **Von Restorff Effect:** the one thing that should stand out is "Reserve a table". It is the only element in the accent color on each screen.
- **Aesthetic-Usability Effect:** polish makes people trust the place and forgive small issues. Consistent spacing, aligned edges, sharp real photos, no stretched images, no orphan words in headings.
- **Peak-End Rule:** people remember the best moment and the end. The peak: the story section (real photos, Mrika at the summit). The end: the reservation section and the form success state ("Table requested. We'll confirm by phone. See you at the summit.") must be the most carefully designed moments.

---

## 8. MOTION AND HIGGSFIELD

- Interactive, not static, but restrained: hover states, smooth tab changes, image reveals on scroll (fade + small 12 to 24px rise, once), sticky section labels, the altitude indicator, menu filtering with smooth layout transitions.
- Use Framer Motion / Motion or CSS; respect `prefers-reduced-motion` (turn off all non-essential motion).
- No scroll-jacking, no parallax stacks, no cursor effects, no count-up numbers, no infinite marquee of logos.
- **Higgsfield (optional, by me, not by you):** I may use Higgsfield only to turn a real photo of the venue into a short, subtle ambient loop (for example the river moving behind the terrace, steam from coffee). Never generate food, people, interiors or anything that doesn't exist. Build the hero to accept either a real photo or a short muted looping video (MP4 + WebM, under 3 MB, with a poster image), uploaded through the admin. If no video is uploaded, use the photo.

---

## 9. ADMIN PANEL (website editor)

Same pattern as Menata's admin, redesigned in the Notion-like style above. Route `/admin`, password-protected (secure auth, hashed password, rate-limited login, no credentials in the repo; use environment variables).

The owner must be able to edit, in Albanian and English:
- Business info: phone, email, address, map link, social links
- Hours per day, plus special closures/holidays (the "Open now" badge reads from this)
- Menu: categories, items (name, description, price in EUR, photo, tags: vegetarian, vegan, spicy, signature, breakfast), reorder by drag, hide/show, mark "sold out"
- Homepage text for every section, and the signature items
- Story text and photos
- Gallery: upload, reorder, delete, alt text (required, both languages)
- Events: date, title, description, poster, auto-hide when past
- Reviews: add real reviews (name, platform, date, rating, text, link). Field note in the UI: "Only paste real reviews, word for word."
- Ratings: platform, score, review count, date checked
- Hero media: photo or video
- Reservations inbox: list of requests with status (new, confirmed, declined), and email notification to the owner on new requests
- SEO: page titles and descriptions

Admin UX: autosave or clear Save button with "Saved" confirmation, undo for deletes, preview before publish, image compression on upload (WebP/AVIF, max 2000px), works on a phone (the owner will edit from his phone).

---

## 10. TECH AND QUALITY

- Use the same stack as `/reference-menata` unless there's a strong reason not to (explain it in `PLAN.md`). Deploy on Vercel.
- Performance: Lighthouse 95+ on Performance, Accessibility, Best Practices, SEO (mobile). LCP under 2.5s, CLS under 0.05. Lazy-load images below the fold, responsive `srcset`, fixed aspect ratios.
- Accessibility: WCAG 2.1 AA, keyboard navigation, visible focus states, labels on every input, alt text on every image, `lang` attribute switching (sq / en).
- SEO: `Restaurant` schema.org JSON-LD (name, address, geo, phone, hours, priceRange, servesCuisine, menu URL, sameAs Instagram), sitemap.xml, robots.txt, hreflang for sq/en, canonical URLs.
- Reservation form: name, phone, date, time, number of guests, note. Validation, spam protection (honeypot + rate limit), clear success and error states. No data stored longer than needed (match the privacy policy).
- Analytics: privacy-friendly (Vercel Analytics or Plausible), no cookie banner needed if no tracking cookies; otherwise add a proper consent banner.
- No `console.log` left, no unused dependencies, no lorem ipsum anywhere at launch.

---

## 11. COPY RULES

- Short sentences. Concrete nouns. Say what's on the plate, where the table is, when it's open.
- Albanian must be natural Kosovo Albanian, checked by a native speaker (me). English must be natural, not translated word for word.
- No em dashes. No exclamation marks in headings. No emoji.
- Mountain language is welcome but light (base camp, summit, ascent), used in a few places, not in every sentence.
- When you don't know something, write `[PLACEHOLDER: what's needed]` in the admin data, never invent it.

---

## 12. FINAL CHECKLIST (run before you say "done")

- [ ] Every item in section 1 (hard rules): search the code and content for purple hex values, `rounded-full` on buttons, emoji characters, the em dash character, "AI", "lorem", "placeholder"
- [ ] Every item in section 2 (launch blockers) done
- [ ] Phone, address, hours identical on every page, in schema.org, and in the footer
- [ ] Every number on the site has a source and date in the admin
- [ ] Every review is real and linked
- [ ] All links clicked (including tel:, mailto:, map, Instagram), no 404s
- [ ] Reservation form tested end to end (success, error, spam, owner email received)
- [ ] Every admin action tested: create, edit, reorder, delete, upload, publish, language switch
- [ ] Tested at 375px, 768px, 1280px, 1920px, in Chrome, Safari (iOS) and Firefox
- [ ] `prefers-reduced-motion` tested
- [ ] Lighthouse scores meet section 10
- [ ] Zero console errors and warnings
- [ ] `MISSING_CONTENT.md` lists everything the owner still needs to send or confirm

When everything passes, give me a short report: what was built, what's still missing from the client, and the Lighthouse scores.
