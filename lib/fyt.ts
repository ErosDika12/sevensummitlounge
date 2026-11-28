import type { MenuItem } from "./types";

export type When = "morning" | "lunch" | "evening";
export type Mood = "light" | "filling" | "drink";
export type Diet = "vegetarian" | "vegan" | "none";

export const TIMES: Record<When, string> = { morning: "09:00", lunch: "13:00", evening: "20:00" };

/** True when the owner has tagged enough of the menu for the flow to make sense. */
export function hasTaggedItems(items: MenuItem[]) {
  return items.some((i) => i.meal_times.length > 0 && (i.tags.includes("light") || i.tags.includes("filling") || i.tags.includes("drink")));
}

export function pickItems(items: MenuItem[], when: When, mood: Mood, diet: Diet): MenuItem[] {
  const ok = items.filter((i) => {
    if (i.sold_out || !i.visible) return false;
    if (diet === "vegan" && !i.tags.includes("vegan")) return false;
    if (diet === "vegetarian" && !(i.tags.includes("vegetarian") || i.tags.includes("vegan"))) return false;
    return i.tags.includes(mood);
  });
  const score = (i: MenuItem) =>
    (i.meal_times.includes(when) ? 4 : 0) + (when === "morning" && i.tags.includes("breakfast") ? 2 : 0) + (i.tags.includes("signature") ? 1 : 0);
  return ok
    .filter((i) => score(i) >= 4 || mood === "drink")
    .sort((a, b) => score(b) - score(a) || a.sort - b.sort)
    .slice(0, 3);
}

