"use client";

import { useSyncExternalStore } from "react";
import { kosovoNow } from "./hours";

const everyHalfMinute = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const never = () => () => {};

/**
 * Current Kosovo time as "YYYY-MM-DDTHH:MM", or null during server render and hydration.
 * Pages are cached, so anything time-based must be computed in the browser.
 */
export function useKosovoStamp(): string | null {
  return useSyncExternalStore(
    everyHalfMinute,
    () => {
      const k = kosovoNow();
      const hh = String(Math.floor(k.minutes / 60)).padStart(2, "0");
      const mm = String(k.minutes % 60).padStart(2, "0");
      return `${k.date}T${hh}:${mm}`;
    },
    () => null
  );
}

/** A query-string value, read only in the browser. */
export function useQueryParam(name: string): string | null {
  return useSyncExternalStore(
    never,
    () => new URLSearchParams(window.location.search).get(name),
    () => null
  );
}
