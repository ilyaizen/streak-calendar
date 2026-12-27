import { ConvexError } from "convex/values";

import { components } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { canAddCalendars, hasPaidSubscription, resolveCalendarAccess } from "./lib/calendar_access";
import type { CalendarAccess } from "./lib/calendar_access";

export const CALENDAR_LIMIT_REACHED = "CALENDAR_LIMIT_REACHED";
export const CALENDAR_LOCKED = "CALENDAR_LOCKED";

export type CalendarState = CalendarAccess<Id<"calendars">> & {
  calendars: Doc<"calendars">[];
};

/** Loads the user's calendars and plan in one place so each mutation checks once. */
export async function loadCalendarState(ctx: QueryCtx | MutationCtx, userId: string): Promise<CalendarState> {
  const [subscriptions, calendars] = await Promise.all([
    ctx.runQuery(components.polar.lib.listUserSubscriptions, { userId }),
    ctx.db
      .query("calendars")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect(),
  ]);
  const access = resolveCalendarAccess(calendars, hasPaidSubscription(subscriptions, Date.now()));
  return { ...access, calendars };
}

export function assertCanAddCalendars(state: CalendarState, added: number): void {
  if (canAddCalendars(state, added)) return;
  throw new ConvexError({ code: CALENDAR_LIMIT_REACHED, limit: state.limit, plan: state.plan });
}

export function assertCalendarWritable(state: CalendarState, calendarId: Id<"calendars">): void {
  if (!state.lockedIds.includes(calendarId)) return;
  throw new ConvexError({ code: CALENDAR_LOCKED, calendarId });
}
