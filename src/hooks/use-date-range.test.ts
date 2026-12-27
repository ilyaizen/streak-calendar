import { describe, expect, it } from "vitest";

import { getDatesForRange, getDayKey, msUntilNextDay } from "./use-date-range";

describe("use-date-range helpers", () => {
  it("keys the local day so 23:59:59.999 and 00:00:00.000 differ", () => {
    const lateNight = new Date(2026, 11, 27, 23, 59, 59, 999);
    const nextMorning = new Date(2026, 11, 28, 0, 0, 0, 0);
    expect(getDayKey(lateNight)).toBe("2026-12-27");
    expect(getDayKey(nextMorning)).toBe("2026-12-28");
  });

  it("schedules the next local midnight, never a zero or negative delay", () => {
    expect(msUntilNextDay(new Date(2026, 11, 27, 23, 59, 59, 999))).toBe(1);
    expect(msUntilNextDay(new Date(2026, 11, 27, 0, 0, 0, 0))).toBe(86_400_000);
  });

  it("rolls the range forward when the local day changes", () => {
    const before = getDatesForRange(2, new Date(2026, 11, 27, 23, 0));
    const after = getDatesForRange(2, new Date(2026, 11, 28, 0, 5));
    expect(before.days).toEqual(["2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(after.days).toEqual(["2026-12-26", "2026-12-27", "2026-12-28"]);
  });
});
