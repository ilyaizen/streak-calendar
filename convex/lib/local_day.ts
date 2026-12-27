/**
 * Calendar-day arithmetic shared by the Convex functions and the client.
 *
 * A completion belongs to the calendar day, in its recorded IANA zone (`tz`), that
 * contains its `completedAt` instant. Rows without a `tz` are legacy rows written by
 * the pre-timezone app; they keep their original UTC bucketing so their displayed day
 * never moves.
 *
 * Pure and runtime-agnostic (only `Intl`), so both sides compute identical keys.
 */

const DAY_MS = 86_400_000;

const partFormatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(tz: string): Intl.DateTimeFormat {
  let formatter = partFormatters.get(tz);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    });
    partFormatters.set(tz, formatter);
  }
  return formatter;
}

/** Wall-clock fields of `ms` in `tz`, expressed as if they were UTC. */
function wallClockUtc(ms: number, tz: string): number {
  const parts: Record<string, number> = {};
  for (const part of partsFormatter(tz).formatToParts(ms)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  return Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
}

/** Offset of `tz` from UTC at instant `ms`, in milliseconds. */
function offsetMs(ms: number, tz: string): number {
  const wholeSecond = Math.floor(ms / 1000) * 1000;
  return wallClockUtc(wholeSecond, tz) - wholeSecond;
}

/** Whether `tz` is an IANA zone name the runtime knows. */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Throws for a zone string the runtime cannot resolve; `undefined` (legacy row) is allowed. */
export function assertValidTimeZone(tz: string | undefined): void {
  if (tz !== undefined && !isValidTimeZone(tz)) throw new Error("Invalid time zone");
}

/** Zone of the running environment (the browser's zone on the client). */
export function currentTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Calendar day (`yyyy-MM-dd`) containing `ms`, in `tz`; UTC when `tz` is absent. */
export function dayKeyInZone(ms: number, tz?: string): string {
  if (tz === undefined) return new Date(ms).toISOString().slice(0, 10);
  return new Date(wallClockUtc(ms, tz)).toISOString().slice(0, 10);
}

/** Calendar day a stored completion belongs to. */
export function completionDayKey(completion: { completedAt: number; tz?: string }): string {
  return dayKeyInZone(completion.completedAt, completion.tz);
}

/** Adds `days` calendar days to a `yyyy-MM-dd` key. */
export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** First instant of the calendar day `key` in `tz` (UTC when absent). */
export function dayStartMs(key: string, tz?: string): number {
  const [y, m, d] = key.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d);
  if (tz === undefined) return wall;
  // Two passes so a DST transition between the guess and the true start is corrected.
  const first = wall - offsetMs(wall, tz);
  return wall - offsetMs(first, tz);
}

/** Last millisecond of the calendar day `key` in `tz` (UTC when absent). */
export function dayEndMs(key: string, tz?: string): number {
  return dayStartMs(addDays(key, 1), tz) - 1;
}

/** Calendar day for a `yyyy-MM-dd` key as a local-midnight `Date` (no UTC parsing). */
export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Instant margin (one day) used when querying a window that may hold rows of neighbouring days. */
export const DAY_QUERY_MARGIN_MS = DAY_MS * 2;

/** Zone-free day number for a `yyyy-MM-dd` key; differences give whole calendar days. */
export function dayIndex(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}
