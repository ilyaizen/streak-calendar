import type { Id } from "@server/convex/_generated/dataModel";
import { describe, expect, it } from "vitest";
import { getCompletionCount, habitDayKeys } from "./completion-utils";

// SAFETY: test-only ids; the functions compare them for equality and never resolve them.
const HABIT = "habit-1" as Id<"habits">;
// SAFETY: test-only id, compared for equality only.
const OTHER = "other" as Id<"habits">;
const NEW_YORK = "America/New_York";

describe("getCompletionCount", () => {
  it("counts a zoned completion on its local day, not the UTC day", () => {
    // 2026-01-10 03:00Z is 2026-01-09 22:00 in New York
    const completions = [{ habitId: HABIT, completedAt: Date.UTC(2026, 0, 10, 3, 0), tz: NEW_YORK }];
    expect(getCompletionCount("2026-01-09", HABIT, completions)).toBe(1);
    expect(getCompletionCount("2026-01-10", HABIT, completions)).toBe(0);
  });

  it("counts a legacy row without tz on its UTC day", () => {
    const completions = [{ habitId: HABIT, completedAt: Date.UTC(2026, 0, 10, 3, 0) }];
    expect(getCompletionCount("2026-01-10", HABIT, completions)).toBe(1);
    expect(getCompletionCount("2026-01-09", HABIT, completions)).toBe(0);
  });
});

describe("habitDayKeys", () => {
  it("returns sorted unique day keys for one habit", () => {
    const completions = [
      { habitId: HABIT, completedAt: Date.UTC(2026, 0, 10, 3, 0), tz: NEW_YORK },
      { habitId: HABIT, completedAt: Date.UTC(2026, 0, 10, 4, 0), tz: NEW_YORK },
      { habitId: OTHER, completedAt: Date.UTC(2026, 0, 12, 12, 0) },
    ];
    expect(habitDayKeys(completions, HABIT)).toEqual(["2026-01-09"]);
  });
});
