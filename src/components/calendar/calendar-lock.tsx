"use client";

import { api } from "@server/convex/_generated/api";
import { Id } from "@server/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { createContext, useContext } from "react";

const CalendarLockContext = createContext(false);

/** Marks a subtree as belonging to a read-only calendar; controls read it to disable themselves. */
export const CalendarLockProvider = CalendarLockContext.Provider;

/** True inside a locked calendar's subtree. */
export function useCalendarLocked(): boolean {
  return useContext(CalendarLockContext);
}

/** True when the calendar is beyond the plan limit. Treats unloaded billing state as locked. */
export function useIsCalendarLocked(calendarId: Id<"calendars">): boolean {
  const status = useQuery(api.billing.status);
  return status === undefined || status.lockedCalendarIds.includes(calendarId);
}

/** Marks a calendar as read-only on the free plan. */
export function ReadOnlyBadge() {
  const t = useTranslations("billing");
  return (
    <span className="rounded-full border bg-secondary px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
      {t("readOnly")}
    </span>
  );
}
