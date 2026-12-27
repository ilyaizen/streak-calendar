/**
 * Pure calendar-access rule. No Convex imports, so it is unit-tested directly.
 *
 * Free accounts keep FREE_CALENDAR_LIMIT calendars. A paid subscription raises
 * the limit to PAID_CALENDAR_LIMIT. Calendars beyond the limit are read-only;
 * the oldest calendars (by creation time) keep access, so lapsing never
 * deletes data and never reorders which calendars are locked.
 */

export const FREE_CALENDAR_LIMIT = 4;
export const PAID_CALENDAR_LIMIT = 50;

export type Plan = "free" | "paid";

export type CalendarRef<Id extends string> = {
  _id: Id;
  _creationTime: number;
};

export type CalendarAccess<Id extends string> = {
  plan: Plan;
  limit: number;
  count: number;
  lockedIds: Id[];
};

export type SubscriptionRef = {
  status: string;
  currentPeriodEnd: string | null;
};

const PAID_STATUSES = { active: true, trialing: true } satisfies Record<string, true>;

/**
 * A subscription grants access while its status is active or trialing and its
 * current period has not ended. A customer who cancels keeps `active` status
 * until the period ends, so canceled-but-paid is covered without a special case.
 */
export function isPaidSubscription(subscription: SubscriptionRef, now: number): boolean {
  if (!Object.hasOwn(PAID_STATUSES, subscription.status)) return false;
  if (subscription.currentPeriodEnd === null) return true;
  return Date.parse(subscription.currentPeriodEnd) > now;
}

export function hasPaidSubscription(subscriptions: ReadonlyArray<SubscriptionRef>, now: number): boolean {
  return subscriptions.some((subscription) => isPaidSubscription(subscription, now));
}

export function calendarLimit(paid: boolean): number {
  return paid ? PAID_CALENDAR_LIMIT : FREE_CALENDAR_LIMIT;
}

/**
 * Resolves the access state for one user. `calendars` may arrive in any order;
 * the oldest-first ordering is computed here and the input is not mutated.
 */
export function resolveCalendarAccess<Id extends string>(
  calendars: ReadonlyArray<CalendarRef<Id>>,
  paid: boolean,
): CalendarAccess<Id> {
  const limit = calendarLimit(paid);
  const oldestFirst = [...calendars].sort(
    (a, b) => a._creationTime - b._creationTime || compareIds(a._id, b._id),
  );
  return {
    plan: paid ? "paid" : "free",
    limit,
    count: calendars.length,
    lockedIds: oldestFirst.slice(limit).map((calendar) => calendar._id),
  };
}

/** True when `added` more calendars fit within the limit. */
export function canAddCalendars<Id extends string>(
  access: CalendarAccess<Id>,
  added: number,
): boolean {
  return access.count + added <= access.limit;
}

function compareIds(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
