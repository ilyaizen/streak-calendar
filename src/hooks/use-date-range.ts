import { endOfDay, format, startOfDay } from "date-fns";
import { useEffect, useMemo, useState } from "react";

/**
 * Custom hook for generating a date range for habit tracking
 * Provides today's date, a start date, and an array of dates in between
 */

/** Local calendar day key (yyyy-MM-dd) for the given instant. */
export const getDayKey = (now: Date) => format(now, "yyyy-MM-dd");

/** Milliseconds from `now` until the next local midnight. */
export const msUntilNextDay = (now: Date) => endOfDay(now).getTime() + 1 - now.getTime();

/**
 * Generates an array of dates between today and a specified number of days in the past
 * @param daysBack - Number of days to look back from today
 * @returns {Object} Object containing:
 *   - today: Current date
 *   - startDate: Date 'daysBack' days ago
 *   - days: Array of ISO date strings between startDate and today (inclusive)
 */
export const getDatesForRange = (daysBack: number, now: Date = new Date()) => {
  const today = endOfDay(now);
  const startDate = startOfDay(new Date(now));
  startDate.setDate(startDate.getDate() - daysBack);

  const days = [];
  for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
    days.push(format(d, "yyyy-MM-dd"));
  }

  return {
    today,
    startDate,
    days,
  };
};

/**
 * React hook that memoizes date range calculations to prevent unnecessary recalculations
 * @param daysBack - Number of days to look back (defaults to 40)
 * @returns {Object} Memoized object containing today's date, start date, and array of dates
 */
export function useDateRange(daysBack: number = 40) {
  // Local calendar day; advances at midnight so the range never goes stale in a long-lived tab
  const [dayKey, setDayKey] = useState(() => getDayKey(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    // Re-arms itself from the fresh clock so a timer that fires early (or after sleep) cannot stall
    const sync = () => {
      const now = new Date();
      setDayKey(getDayKey(now));
      timer = setTimeout(sync, msUntilNextDay(now));
    };

    // Background tabs throttle timers and laptops sleep through them; re-check when visible again
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      sync();
    };

    sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Memoize the date range; recompute when daysBack or the local day changes
  const { today, startDate, days } = useMemo(
    () => getDatesForRange(daysBack),
    // dayKey is the invalidation signal: the range depends on the current local day
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [daysBack, dayKey]
  );

  return {
    today,
    startDate,
    days,
  };
}
