import { isoDate, startOfWeekUTC } from "./date";

/* ===========================================================================
   Weekly progress (ADR 0007) — steps taken since Monday, in the user's zone.
   ---------------------------------------------------------------------------
   A challenge's own `date` is a UTC day key, so it cannot say which local week
   a step belongs to: at 00:30 on a Monday in Amsterdam the key is still
   Sunday's. The moment of validation can, so the count reads `validatedAt`.
=========================================================================== */

/** "YYYY-MM-DD" on the wall calendar of `timeZone` at `instant`. */
export function localDay(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The Monday of the local week containing `instant`, as "YYYY-MM-DD". */
export function localWeekStart(instant: Date, timeZone: string): string {
  return isoDate(startOfWeekUTC(new Date(`${localDay(instant, timeZone)}T00:00:00Z`)));
}

/** How many of these validations fall in the current local week. */
export function countWeekSteps(validatedAt: Date[], now: Date, timeZone: string): number {
  const monday = localWeekStart(now, timeZone);
  // ISO day strings compare in calendar order.
  return validatedAt.filter((d) => localDay(d, timeZone) >= monday).length;
}
