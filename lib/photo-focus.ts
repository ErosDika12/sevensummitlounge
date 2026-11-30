/**
 * Where the subject sits in each photo (CSS object-position), so a 4/5 crop keeps the dish
 * or the table in the middle. Photos not listed are centred. Keyed by the raw filename.
 */
export const PHOTO_FOCUS: Record<string, string> = {
  // Wide shots: most of the crop happens left and right.
  "interior-candlelit-dinner.jpg": "42% 55%", // the candles and the set plates
  "terrace-planters.jpg": "62% 50%", // the tables and the guest by the glass
  "event-candle-table.jpg": "45% 60%",
  // Portrait dishes: a little lift so the plate is not cut at the bottom.
  "food-risotto-served.jpg": "50% 45%",
  "food-mixed-platter.jpg": "50% 55%",
  "food-breakfast-pan.jpg": "50% 60%",
  "food-cocktail.jpg": "50% 40%",
  "interior-expedition-wall.jpg": "50% 35%", // the suit and helmet
};

export const focusOf = (file: string) => PHOTO_FOCUS[file] ?? "50% 50%";
