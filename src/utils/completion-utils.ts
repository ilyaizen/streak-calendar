import { Id } from "@server/convex/_generated/dataModel";
import {
  completionDayKey,
  currentTimeZone,
  dayKeyInZone,
  dayStartMs,
} from "@server/convex/lib/local_day";

/**
 * Utility functions for handling habit completion calculations.
 * A completion belongs to the calendar day (`yyyy-MM-dd`) it falls on in its recorded zone;
 * legacy rows without a zone are bucketed in UTC (see convex/lib/local_day.ts).
 */

/**
 * Timestamp and zone to record a completion for a calendar day picked in the grid.
 * Today is stamped with the current instant; other days with the first instant of that day
 * in the user's zone, so the completion lands on the picked day.
 */
export function completionTimeForDay(
  dayKey: string,
  tz: string = currentTimeZone()
) {
  const completedAt =
    dayKey === dayKeyInZone(Date.now(), tz) ? Date.now() : dayStartMs(dayKey, tz);
  return { completedAt, tz };
}

/**
 * Sorted unique calendar-day keys on which a habit was completed.
 */
export function habitDayKeys(
  completions: Array<{ habitId: Id<"habits">; completedAt: number; tz?: string }>,
  habitId: Id<"habits">
): string[] {
  const keys = new Set<string>();
  for (const c of completions) {
    if (c.habitId === habitId) keys.add(completionDayKey(c));
  }
  return [...keys].sort();
}

/**
 * Calculates the number of times a habit was completed on a specific calendar day.
 *
 * @param dayKey - The calendar day to check (`yyyy-MM-dd`)
 * @param habitId - The ID of the habit to check
 * @param completions - Completion records with habit IDs, timestamps and optional zones
 * @returns Number of times the habit was completed on that day
 */
export function getCompletionCount(
  dayKey: string,
  habitId: Id<"habits">,
  completions:
    | Array<{
        habitId: Id<"habits">;
        completedAt: number;
        tz?: string;
      }>
    | null
    | undefined
) {
  if (!Array.isArray(completions)) return 0;

  return completions.filter(
    (completion) => completion.habitId === habitId && completionDayKey(completion) === dayKey
  ).length;
}
