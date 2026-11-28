import "server-only";
import { cache } from "react";
import { getSiteData } from "./content";
import { mergeUi, type UiKey } from "./ui-strings";
import type { Lang } from "./types";

export const loadSite = cache(getSiteData);

export type T = Record<UiKey, string>;

export function uiFor(saved: Parameters<typeof mergeUi>[0], lang: Lang): T {
  const ui = mergeUi(saved);
  return Object.fromEntries(Object.entries(ui).map(([k, v]) => [k, v[lang]])) as T;
}
