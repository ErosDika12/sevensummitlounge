import type { Closure, Hours } from "./types";

export const TZ = "Europe/Belgrade"; // Kosovo time (CET/CEST)

/** Current date parts in Kosovo, independent of the visitor's own time zone. */
export function kosovoNow(d = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  );
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday);
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    weekday, // 0 = Monday
  };
}

export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export function closureOn(date: string, closures: Closure[]): Closure | undefined {
  return closures.find((c) => date >= c.date_from && date <= c.date_to);
}

/** Opening window for a date, or null when closed that day. Handles closing after midnight. */
export function windowFor(date: string, hours: Hours[], closures: Closure[]): { open: number; close: number } | null {
  if (closureOn(date, closures)) return null;
  const h = hours.find((x) => x.weekday === weekdayOf(date));
  if (!h || h.closed) return null;
  const open = toMin(h.opens);
  let close = toMin(h.closes);
  if (close <= open) close += 24 * 60;
  return { open, close };
}

export function isOpenAt(date: string, minutes: number, hours: Hours[], closures: Closure[]): boolean {
  const w = windowFor(date, hours, closures);
  return !!w && minutes >= w.open && minutes < w.close;
}

export type OpenState = { open: boolean; today: { opens: string; closes: string } | null; nextOpen: string | null };

export function openState(hours: Hours[], closures: Closure[], now = new Date()): OpenState {
  const k = kosovoNow(now);
  const h = hours.find((x) => x.weekday === k.weekday);
  const todayWin = windowFor(k.date, hours, closures);
  const open = isOpenAt(k.date, k.minutes, hours, closures);
  return {
    open,
    today: todayWin && h ? { opens: h.opens, closes: h.closes } : null,
    nextOpen: !open && todayWin && k.minutes < todayWin.open && h ? h.opens : null,
  };
}
