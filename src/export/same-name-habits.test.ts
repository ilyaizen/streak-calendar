/**
 * Fixture: two habits with the SAME name ("Stretch") living in two DIFFERENT
 * calendars ("Work" and "Personal"), plus two same-named habits inside one
 * calendar ("Daily" position 1 and 2 — the colliding-position case).
 *
 * This reproduces the audit failure (convex/calendar_sync.ts:71-94 groups
 * completions by habit name; every "Stretch" habit receives the merged history).
 * The v2 export format (src/export/export-format.ts) gives each habit a stable
 * ID derived from calendar + name + position, so the restore fixture keeps the
 * two histories separate.
 */
import { describe, expect, it } from "vitest";

import {
  buildV2Export,
  calendarStableId,
  EXPORT_FORMAT_VERSION,
  habitStableId,
  parseExportFile,
  type CompletionsById,
} from "./export-format";

const LEGACY_NAME_KEY = (name: string) => encodeURIComponent(name);

/** The legacy v1 shape the current hook produces (what collides today). */
function buildLegacyV1Export(
  calendars: Parameters<typeof buildV2Export>[0],
  completionsByName: Record<string, { completedAt: number }[]>
) {
  return {
    calendars: calendars.map((calendar) => ({
      ...calendar,
      habits: calendar.habits.map((habit) => ({
        ...habit,
        // Audit line 74: every same-named habit gets the same merged array.
        completions: completionsByName[LEGACY_NAME_KEY(habit.name)] ?? [],
      })),
    })),
  };
}

describe("same-named habits: export/restore collision fixture", () => {
  const calendars = [
    {
      name: "Work",
      colorTheme: "blue",
      position: 1,
      habits: [{ name: "Stretch", position: 1, timerDuration: 300 }],
    },
    {
      name: "Personal",
      colorTheme: "green",
      position: 2,
      habits: [
        { name: "Stretch", position: 1, timerDuration: undefined },
        // Same name twice INSIDE one calendar (positions differ).
        { name: "Stretch", position: 2, timerDuration: undefined },
      ],
    },
  ];

  const workStretchHistory = [
    { completedAt: 1_700_000_010_000 },
    { completedAt: 1_700_000_020_000 },
  ];
  const personalStretchHistory = [{ completedAt: 1_790_000_010_000 }];
  const dailyNestedHistory = [{ completedAt: 1_780_000_010_000 }];

  // What the legacy (buggy) import path would do — kept here to document the bug.
  const legacyCompletionsByName = {
    [LEGACY_NAME_KEY("Stretch")]: [
      ...workStretchHistory,
      ...personalStretchHistory,
      ...dailyNestedHistory,
    ],
    [LEGACY_NAME_KEY("Journal")]: [{ completedAt: 1_700_000_030_000 }],
  };

  it("reproduces the v1 bug: name-keyed completions collide across calendars", () => {
    const legacy = buildLegacyV1Export(calendars, legacyCompletionsByName);
    const workStretch = legacy.calendars[0].habits[0];
    const personalStretch = legacy.calendars[1].habits[0];

    // Both same-named habits received the IDENTICAL merged history: the bug.
    expect(workStretch.completions).toEqual(personalStretch.completions);
    expect(workStretch.completions).toHaveLength(4);
  });

  it("v2 stable IDs separate the two same-named habits in different calendars", () => {
    const completionsById: CompletionsById = {
      // IDs pre-computed the way buildV2Export will derive them.
      [habitStableId(calendarStableId("Work", "blue", 1), "Stretch", 1)]: workStretchHistory,
      [habitStableId(calendarStableId("Personal", "green", 2), "Stretch", 1)]:
        personalStretchHistory,
      [habitStableId(calendarStableId("Personal", "green", 2), "Stretch", 2)]: dailyNestedHistory,
    };

    const file = buildV2Export(calendars, completionsById, 1_800_000_000_000);

    expect(file.formatVersion).toBe(EXPORT_FORMAT_VERSION);
    const workStretch = file.calendars[0].habits[0];
    const personalStretchA = file.calendars[1].habits[0];
    const personalStretchB = file.calendars[1].habits[1];

    // Distinct stable IDs and intact, un-merged histories.
    expect(
      new Set([workStretch.stableId, personalStretchA.stableId, personalStretchB.stableId]).size
    ).toBe(3);
    expect(workStretch.completions).toEqual(workStretchHistory);
    expect(personalStretchA.completions).toEqual(personalStretchHistory);
    expect(personalStretchB.completions).toEqual(dailyNestedHistory);
  });

  it("stable IDs are deterministic across runs (restore-safe)", () => {
    const once = habitStableId("cal:x", "Stretch", 1);
    const twice = habitStableId("cal:x", "Stretch", 1);
    expect(once).toBe(twice);
    expect(habitStableId("cal:x", "Stretch", 2)).not.toBe(once);
  });

  it("order-sensitivity: same parts in different order produce different IDs", () => {
    // ["a","bc"] vs ["ab","c"] must not collide (length-prefixed hashing).
    const fileA = buildV2Export(
      [{ name: "a", colorTheme: "bc", position: undefined, habits: [] }],
      {},
      0
    );
    const fileB = buildV2Export(
      [{ name: "ab", colorTheme: "c", position: undefined, habits: [] }],
      {},
      0
    );
    expect(fileA.calendars[0].stableId).not.toBe(fileB.calendars[0].stableId);
  });

  it("round-trips through JSON and parseExportFile", () => {
    const completionsById: CompletionsById = {
      [habitStableId(calendarStableId("Work", "blue", 1), "Stretch", 1)]: workStretchHistory,
    };
    const file = buildV2Export(calendars, completionsById, 1_800_000_000_000);

    const parsed = parseExportFile(JSON.parse(JSON.stringify(file)));
    expect("legacyV1" in parsed).toBe(false);
    if ("legacyV1" in parsed) throw new Error("v2 file misdetected as legacy");
    expect(parsed.calendars[0].habits[0].completions).toEqual(workStretchHistory);
  });

  it("detects legacy v1 files so the importer can use the old path", () => {
    const legacy = buildLegacyV1Export(calendars, legacyCompletionsByName);
    const parsed = parseExportFile(JSON.parse(JSON.stringify(legacy)));
    expect(parsed).toEqual({ legacyV1: true, data: expect.anything() });
  });

  it("unmatched stable IDs degrade to empty history, not another habit's history", () => {
    const file = buildV2Export(calendars, { "hab:unknown": workStretchHistory }, 0);
    // The known bug symptom — same-named habit receiving foreign completions —
    // cannot happen with ID-keyed lookup.
    expect(file.calendars[1].habits[0].completions).toEqual([]);
  });
});
