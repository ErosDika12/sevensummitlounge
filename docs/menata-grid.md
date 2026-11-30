# Menata photo grids: measured values

Source: ../reference-menata/frontend/src/styles.css (file:line below) and the live site
https://taverna-menata-production.up.railway.app, measured in Chrome on 2026-11-30.
Screenshots: ../screenshots/menata/ (menata-home-*, menata-gallery-*, menata-menu-*).

Widths: 375 = base rules, 768 = min-width:768, 1440 = min-width:1024 (content max-width caps it).

## Global
| Token | Value | Source |
|---|---|---|
| Radius (large / small) | 14px / 10px | styles.css:25-26 |
| Shadow | 0 2px 12px rgba(43,38,32,.08) | :27 |
| Card padding token | 14px 16px | :29 |
| Section padding (vertical) | 24 / 32 / 40px | :31, 2250, 2303 |
| Page side padding | 16 / 24 / 36px | :32, 2250, 2303 |
| h2 | clamp(1.25rem, 3.5vw, 1.5rem), display serif, lh 1.2, left aligned, no eyebrow, no letter-spacing | :84-90 |
| Section max width | 1060px | :466-473 |

## 1. Home gallery (the even photo grid)
| | 375 | 768 | 1440 |
|---|---|---|---|
| Columns | 3 | 3 | 3 |
| Gap | 6px (8px above 430) | 10px | 12px |
| Measured tile | 110 x 138 | 233 x 292 | 321 x 402 |
- Aspect ratio 4/5, radius 14px, shadow as global, object-fit cover (:1470-1490, 797-808).
- 9 fixed slots = 3 full rows. No captions.

## 2. Menu dish cards (the repeated card)
| | 375 | 768 | 1440 |
|---|---|---|---|
| Columns | 2 | 3 | 3 (max-width 980) |
| Gap | 12px | 18px | 22px |
| Measured card | 166 wide | 228 wide | 248 wide |
| Measured image | 152 x 114 | 214 x 161 | 234 x 176 |
- Card: padding 6px 6px 10px, radius 18px, 1px border (line colour), shadow 0 4px 16px rgba(43,38,32,.07) (:1639-1656).
- Image: aspect 4/3, radius 12px, object-fit cover, object-position center (:1663-1683, 3131).
- Body: padding 10px 4px 0. Order: image, name, short text. No price on the card (:1690, Menu.jsx:70-90).
- Name: display serif 700, 1.05 / 1.2 / 1.3rem. Text: 0.82 / 0.9rem, muted (:1706, 1754, 1775, 1718, 1758).
- Rows: grid-auto-rows 1fr, so every card in a row has the same height (:3127).
- Odd counts: last row is partial, cards keep their size, left aligned.
- Dishes without a photo show a beige "Nuk është shtuar foto" placeholder (we will not copy this: our rule is never an empty photo slot).

## 3. Menu category grid
- 2 / 3 / 4 columns, gap 12 / 14px, max-width 960 (:1578, 1743, 1763).

## 4. Menu top level (Food / Drinks)
- 1 column on phones, 2 columns from 768, gap 16, max-width 720 (:1532, 1732). Used as the pattern for a 2-item row.

## 5. About timeline photo
- 16/9, radius 10px, shadow, cover (:3288-3308).

## Notes
- Menata's section buttons are pill shaped: not copied (house rule: no pill buttons).
- Menata uses separate components per section; we will use one Card (owner's request), with Menata's dish card values.
