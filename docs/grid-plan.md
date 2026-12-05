> Note (v10, December 2026): the admin, database and booking form described below were removed. Content now lives in content/*.json; see README.md.

# v6 grid plan (waiting for owner OK)

Branch v6-grid, preview only. Layout only: no text, data or admin changes.

## Shared rules
- **One Card** for food, spaces, events and /menu, built from Menata's dish card:
  padding 6px 6px 10px, radius 18px, 1px border, shadow 0 4px 16px rgba(43,29,22,.07),
  image radius 12px, body padding 10px 4px 0, title in Fraunces, caption in Lora, muted.
- **One image ratio: 4/5** for every Card and every gallery tile.
  Menata's cards are 4/3, but 15 of our 16 photos are portrait (0.79 to 0.93) and event posters are 4/5.
  4/3 would cut the top and bottom off the dishes and the text off the posters. 4/5 is Menata's gallery ratio, so it is still their system.
- **Focus point** per photo (object-position) stored in lib/photo-focus.ts, so the dish sits in the centre.
- **Grid**: 2 columns at 375 (gap 12), 3 at 768 (gap 18), 3 at 1440 (gap 22, max 980px). Gallery: 3 columns at every width, gaps 6 / 10 / 12.
- **Section spacing**: Menata's 24 / 32 / 40px vertical, 16 / 24 / 36px sides, h2 at clamp(1.25rem, 3.5vw, 1.5rem). Same everywhere.
- **Header**: logo, SQ/EN, menu button at every width. "Rezervo tavolinë" and the desktop links go (links stay in the menu panel). Rezervo stays in the phone bottom bar.
- **Home counts** fill whole rows: with 2 and 3 columns that means 6 (or 12). Spaces use the 2-column pattern (Menata's Food/Drinks row) at every width because there are only 2.

## Photo inventory (finding)
- `interior-wood-bar.jpg` and `interior-wood-detail.jpg` are the **same file** (identical checksum), so home currently shows it twice. I will drop `interior-wood-detail`.
- `interior-candlelit-dinner` is used twice on home today (mosaic and booking).
- Not used: `hero-terrace-glass` (the NO SMOKING / man on phone shot), `food-whisky` (cold, rated unusable).
- That leaves **15 unique usable photos**.

## Sections (home)
| Section | Pattern | Items | Photos (each once per page) |
|---|---|---|---|
| Hero | full-bleed (not a grid) | 1 | event-candle-table |
| Food | Card grid 2/3/3 | 6 (3 rows at 375, 2 rows at 768+) | food-risotto-served, food-mixed-platter, food-pizza, food-breakfast-pan, food-pasta, food-crepes |
| The place | Card, 2 columns at every width | 2 | terrace-planters, interior-wood-bar |
| Gallery | Menata gallery, 3 columns, 4/5, no captions | **3** (one row) | food-coffee, food-cocktail, food-omelette |
| Story | single photo, Card image style | 1 | interior-expedition-wall |
| Team | Card grid 2/3/3 (hidden until photos) | 2, 3 or 6 depending on how many | owner photos |
| Events | slider, each slide is one Card (4/5 poster, title, date) | 1 visible at a time | owner posters |
| Booking | form + one photo, Card image style | 1 | interior-candlelit-dinner |

Unused on home: food-risotto (spare). With 15 photos and the rules above, the gallery can only be 3, not 6.
**Alternative (B)**: drop the booking photo, and the gallery becomes 6 (adds interior-candlelit-dinner, food-risotto, and one more is still missing, so it would need food-whisky). I recommend **A** (gallery 3, keep the booking photo, no whisky).

## /menu
- Card grid 2/3/3. Every confirmed dish shows. The last row may be partial: cards keep the same size, left aligned (Menata's rule). Nothing is hidden.
- Dishes without a photo: same Card size, with a warm paper panel showing the small hand-drawn coffee cup instead of a photo (not a "no photo" label). Card title, text, price and allergen tags below as now.
- Lightbox on tap stays.

## /story
- The summit timeline keeps its list layout (it is a timeline, not a grid), with the Card image style (radius 12, same shadow). Empty summit slots are now hidden instead of showing a labelled placeholder (house rule from v5: never show an empty photo slot).

## Odd numbers
- Home: show the largest whole-row count (6 for food, 2 for spaces).
- Team: 2-column pattern at every width. An odd last member keeps the same card size, left aligned (these are real people, so none is hidden). Never a fake or empty card.
- /menu: all dishes, last row partial, left aligned.

## Open points for the owner
1. OK with 4/5 for every card instead of Menata's 4/3? (reason above)
2. Gallery 3 (A, recommended) or 6 with the whisky photo and no booking photo (B)?
3. OK to remove the desktop nav links along with the header Rezervo button (they stay in the menu panel)?
