/**
 * Message keys for weekday and month names, matching `weekDays`, `weekDaysShort`
 * and `monthNames` in `src/messages/en.json`. Indexing by the JS date getters
 * yields literal key types, which keeps `t(\`monthNames.${key}\`)` checked.
 */
export const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

export const MONTH_KEYS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
] as const;
export type MonthKey = (typeof MONTH_KEYS)[number];

export function weekdayKey(date: Date): WeekdayKey {
  return WEEKDAY_KEYS[date.getDay()];
}

export function monthNameKey(date: Date): MonthKey {
  return MONTH_KEYS[date.getMonth()];
}
