// The one place that decides the order of the Menu categories. Used by the public Menu page
// and by the homepage Menu rotator, so both always show the categories in the same order.
// Plain JavaScript (no JSX, no browser APIs) so the order can be tested in Node.

export const FOOD_ORDER = [
  { id: 'breakfast', keys: ['mengjes', 'breakfast'] },
  { id: 'lunch', keys: ['dreka', 'lunch'] },
  { id: 'dinner', keys: ['darka', 'dinner'] },
  { id: 'daily-offers', keys: ['oferte ditore', 'ofertat ditore', 'daily offers', 'daily specials'] },
  { id: 'daily-menu', keys: ['meny ditore', 'daily menu'] },
  { id: 'salads', keys: ['sallata', 'sallatat', 'salads'] },
  { id: 'mains', keys: ['pjata kryesore', 'main dishes'] },
  { id: 'sides', keys: ['pjata shtese', 'side dishes'] }
];

export const DRINK_ORDER = [
  // Draft Beer first, then Other Beers (owner meeting).
  { id: 'draft-beers', keys: ['birrat draft', 'draft beer'] },
  { id: 'beers', keys: ['birrat', 'beers'] },
  { id: 'wines', keys: ['verera', 'wines'] },
  { id: 'cocktails', keys: ['koktella', 'koktelet', 'cocktails'] },
  { id: 'shots', keys: ['shots'] },
  { id: 'raki', keys: ['raki'] },
  { id: 'whiskey', keys: ['whiskey'] },
  { id: 'vodka', keys: ['vodka'] },
  { id: 'gin', keys: ['gin'] },
  { id: 'rum', keys: ['rum'] },
  { id: 'tequila', keys: ['tequila'] },
  { id: 'liqueurs', keys: ['likere', 'liker', 'liqueurs'] },
  { id: 'cognac', keys: ['cognac'] },
  { id: 'champagne', keys: ['shampanje', 'champagne'] }
];

export function categoryKey(name = '') {
  return String(name)
    .normalize('NFC')
    .replace(/ë/g, 'e')
    .replace(/Ë/g, 'E')
    .toLowerCase()
    .trim();
}

export function matchOrderEntry(name, orderList) {
  const key = categoryKey(name);
  return orderList.findIndex((entry) => entry.keys.some((k) => key === k || key.includes(k)));
}

/** Known categories in the listed order; others after them, by their own sort value (stable). */
export function sortByOrder(list, orderList) {
  return [...list].sort((a, b) => {
    const ra = matchOrderEntry(a.name, orderList);
    const rb = matchOrderEntry(b.name, orderList);
    const ia = ra >= 0 ? ra : 999;
    const ib = rb >= 0 ? rb : 999;
    if (ia !== ib) return ia - ib;
    return (a.sort ?? 0) - (b.sort ?? 0);
  });
}

export function isDailyOffersCategory(name = '') {
  return /ofert/i.test(name) || /daily\s*(specials?|offers?)/i.test(name);
}

/** Food and drinks categories, each in the Menu's order. Items keep the order the API gives. */
export function sortedMenu(categories) {
  const list = Array.isArray(categories) ? categories : [];
  return {
    food: sortByOrder(
      list.filter((c) => c.type === 'food'),
      FOOD_ORDER
    ),
    drinks: sortByOrder(
      list.filter((c) => c.type === 'drinks'),
      DRINK_ORDER
    )
  };
}

/** The name the visitor sees for a category ("Ofertat Ditore" / "Daily Specials" for the daily offers). */
export function categoryLabel(category, dailyOffersLabel) {
  if (!category) return '';
  return isDailyOffersCategory(category.name) && dailyOffersLabel ? dailyOffersLabel : category.name;
}
