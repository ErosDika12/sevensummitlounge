import {
  Beer,
  CakeSlice,
  Coffee,
  CookingPot,
  CupSoda,
  EggFried,
  Martini,
  Pizza,
  Salad,
  Soup,
  Utensils,
  Wine,
  Sandwich,
  IceCreamCone,
  type LucideProps,
} from "lucide-react";

/** One icon set (Lucide), one stroke weight everywhere. */
export const STROKE = 1.5;

export const CATEGORY_ICONS = {
  "egg-fried": EggFried,
  soup: Soup,
  salad: Salad,
  "cooking-pot": CookingPot,
  pizza: Pizza,
  utensils: Utensils,
  "cake-slice": CakeSlice,
  coffee: Coffee,
  martini: Martini,
  beer: Beer,
  wine: Wine,
  "cup-soda": CupSoda,
  sandwich: Sandwich,
  "ice-cream-cone": IceCreamCone,
} as const;

export function CategoryIcon({ name, ...props }: { name: string } & LucideProps) {
  const C = CATEGORY_ICONS[name as keyof typeof CATEGORY_ICONS] ?? Utensils;
  return <C strokeWidth={STROKE} aria-hidden="true" {...props} />;
}
