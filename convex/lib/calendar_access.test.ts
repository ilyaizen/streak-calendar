import { describe, expect, it } from "vitest";

import {
  calendarLimit,
  canAddCalendars,
  FREE_CALENDAR_LIMIT,
  isPaidSubscription,
  PAID_CALENDAR_LIMIT,
  resolveCalendarAccess,
} from "./calendar_access";

// Calendars created in order c1..cN; creation time increases with the index.
function calendars(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    _id: `c${index + 1}`,
    _creationTime: 1_000 + index,
  }));
}

const NOW = Date.parse("2026-06-01T00:00:00Z");

describe("resolveCalendarAccess (free plan)", () => {
  it("allows creating while below the free limit", () => {
    expect(canAddCalendars(resolveCalendarAccess(calendars(3), false), 1)).toBe(true);
  });

  it("blocks the fifth calendar at the free limit boundary", () => {
    const access = resolveCalendarAccess(calendars(4), false);
    expect(access.limit).toBe(FREE_CALENDAR_LIMIT);
    expect(canAddCalendars(access, 1)).toBe(false);
    expect(access.lockedIds).toEqual([]);
  });

  it("locks everything beyond the four oldest after a lapse", () => {
    const access = resolveCalendarAccess(calendars(5), false);
    expect(access.plan).toBe("free");
    expect(access.lockedIds).toEqual(["c5"]);
  });

  it("orders by creation time, not by display position", () => {
    const reversed = [...calendars(5)].reverse();
    expect(resolveCalendarAccess(reversed, false).lockedIds).toEqual(["c5"]);
  });

  it("unlocks the remaining calendars when a locked one is deleted", () => {
    const afterDelete = calendars(5).filter((calendar) => calendar._id !== "c5");
    const access = resolveCalendarAccess(afterDelete, false);
    expect(access.lockedIds).toEqual([]);
    expect(canAddCalendars(access, 1)).toBe(false);
  });

  it("unlocks when an unlocked calendar is deleted from five", () => {
    const afterDelete = calendars(5).filter((calendar) => calendar._id !== "c2");
    expect(resolveCalendarAccess(afterDelete, false).lockedIds).toEqual([]);
  });

  it("rejects an import that would push the count past the limit", () => {
    const access = resolveCalendarAccess(calendars(3), false);
    expect(canAddCalendars(access, 1)).toBe(true);
    expect(canAddCalendars(access, 2)).toBe(false);
  });
});

describe("resolveCalendarAccess (paid plan)", () => {
  it("raises the limit and locks nothing below it", () => {
    const access = resolveCalendarAccess(calendars(5), true);
    expect(access.plan).toBe("paid");
    expect(access.limit).toBe(PAID_CALENDAR_LIMIT);
    expect(access.lockedIds).toEqual([]);
    expect(canAddCalendars(access, 1)).toBe(true);
  });

  it("stops creation at the hard cap of 50", () => {
    expect(canAddCalendars(resolveCalendarAccess(calendars(49), true), 1)).toBe(true);
    expect(canAddCalendars(resolveCalendarAccess(calendars(50), true), 1)).toBe(false);
  });

  it("accepts an import that lands exactly on the cap and rejects one over it", () => {
    expect(canAddCalendars(resolveCalendarAccess(calendars(46), true), 4)).toBe(true);
    expect(canAddCalendars(resolveCalendarAccess(calendars(46), true), 5)).toBe(false);
  });

  it("locks calendars above the cap if a lapsed account later resubscribes past it", () => {
    const access = resolveCalendarAccess(calendars(52), true);
    expect(access.lockedIds).toEqual(["c51", "c52"]);
  });
});

describe("calendarLimit", () => {
  it("maps plan to limit", () => {
    expect(calendarLimit(false)).toBe(4);
    expect(calendarLimit(true)).toBe(50);
  });
});

describe("isPaidSubscription", () => {
  it("grants access to a canceled subscription still inside its paid period", () => {
    const cancelledButPaid = {
      status: "active",
      currentPeriodEnd: "2026-07-01T00:00:00Z",
    };
    expect(isPaidSubscription(cancelledButPaid, NOW)).toBe(true);
  });

  it("denies access once the paid period has ended", () => {
    const lapsed = { status: "active", currentPeriodEnd: "2026-05-01T00:00:00Z" };
    expect(isPaidSubscription(lapsed, NOW)).toBe(false);
  });

  it("denies access for an ended subscription", () => {
    const ended = { status: "canceled", currentPeriodEnd: "2026-07-01T00:00:00Z" };
    expect(isPaidSubscription(ended, NOW)).toBe(false);
  });

  it("grants access while trialing", () => {
    expect(isPaidSubscription({ status: "trialing", currentPeriodEnd: null }, NOW)).toBe(true);
  });

  it("denies unpaid and incomplete subscriptions", () => {
    const future = "2026-07-01T00:00:00Z";
    expect(isPaidSubscription({ status: "past_due", currentPeriodEnd: future }, NOW)).toBe(false);
    expect(isPaidSubscription({ status: "incomplete", currentPeriodEnd: future }, NOW)).toBe(false);
  });

  it("treats prototype keys as unknown statuses", () => {
    expect(isPaidSubscription({ status: "constructor", currentPeriodEnd: null }, NOW)).toBe(false);
  });
});
