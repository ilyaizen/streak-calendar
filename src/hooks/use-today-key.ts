import { currentTimeZone, dayKeyInZone } from "@server/convex/lib/local_day";
import { useEffect, useState } from "react";

const REFRESH_MS = 60_000;

/** Calendar day (`yyyy-MM-dd`) of now in the browser's zone; re-checked every minute so it rolls over at midnight. */
export function useTodayKey(): string {
  const [todayKey, setTodayKey] = useState(() => dayKeyInZone(Date.now(), currentTimeZone()));

  useEffect(() => {
    const id = setInterval(() => setTodayKey(dayKeyInZone(Date.now(), currentTimeZone())), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  return todayKey;
}
