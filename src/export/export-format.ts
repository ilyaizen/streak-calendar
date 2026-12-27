/**
 * Stable export identifiers and a versioned export format for streak-calendar.
 *
 * PROBLEM (audit 2026-09-16, convex/calendar_sync.ts:71-94 + src/hooks/use-import-export.ts:68-75):
 * `exportCompletions` groups completion history by habit NAME (URI-encoded) and
 * `useImportExport` assigns that same group to every habit of that name. When two
 * habits share a name (even in different calendars), their histories collide on
 * export and are merged/duplicated on import.
 *
 * PROPOSED SCHEMA v2 (backward compatible with v1 on import):
 *
 * {
 *   "$schema": "streak-calendar/export",
 *   "formatVersion": 2,
 *   "exportedAt": 1730000000000,        // epoch ms
 *   "calendars": [
 *     {
 *       "stableId": "cal:c_1a2b3c...",  // stable per calendar (see buildStableIds)
 *       "name": "Work",
 *       "colorTheme": "blue",
 *       "position": 1,
 *       "habits": [
 *         {
 *           "stableId": "hab:k_9f8e7d...",  // stable per habit, unique across the file
 *           "name": "Stretch",
 *           "position": 1,
 *           "timerDuration": 60,
 *           "completions": [{ "completedAt": 1730001000000 }]
 *         }
 *       ]
 *     }
 *   ]
 * }
 *
 * Stable ID design:
 * - Computed at export time from durable data, NOT from Convex auto-generated `_id`
 *   (those are machine-local and do not survive export -> restore into another account).
 * - `cal:<base36Key>` where the calendar key is derived from name + colorTheme + position.
 * - `hab:<base36Key>` where the habit key is derived from the parent calendar key +
 *   habit name + position, so two same-named habits in different calendars never
 *   collide (different calendar prefix) and two same-named habits in the SAME
 *   calendar don't collide either (position is part of the key).
 * - v1 files (no stableId / no formatVersion) are treated as formatVersion 1 and
 *   import via the legacy name-matching path.
 */
import { createHash } from "node:crypto";

export const EXPORT_FORMAT_VERSION = 2;
export const SCHEMA_ID = "streak-calendar/export";

/**
 * Derive a short deterministic key from an ordered list of string parts.
 * Uses a length-prefixed join so ["a", "bc"] and ["ab", "c"] hash differently.
 */
function stableKey(parts: string[]): string {
  const hash = createHash("sha256");
  for (const part of parts) {
    hash.update(`${part.length}:`, "utf8");
    hash.update(part, "utf8");
  }
  // 12 bytes = 24 base36 chars: collision-proof for user-scale data, human-pasteable.
  return hash.digest().subarray(0, 12).toString("base64url");
}

/** Stable ID for a calendar. parts: name, colorTheme, position. */
export function calendarStableId(
  name: string,
  colorTheme: string,
  position: number | undefined
): string {
  return `cal:${stableKey([name, colorTheme, String(position ?? 0)])}`;
}

/** Stable ID for a habit, namespaced under its parent calendar's stable ID. */
export function habitStableId(
  calendarId: string,
  name: string,
  position: number | undefined
): string {
  return `hab:${stableKey([calendarId, name, String(position ?? 0)])}`;
}

export type ExportedCompletion = { completedAt: number; tz?: string };

export type ExportedHabitV2 = {
  stableId: string;
  name: string;
  position?: number;
  timerDuration?: number;
  completions: ExportedCompletion[];
};

export type ExportedCalendarV2 = {
  stableId: string;
  name: string;
  colorTheme: string;
  position?: number;
  habits: ExportedHabitV2[];
};

export type ExportFileV2 = {
  $schema: typeof SCHEMA_ID;
  formatVersion: typeof EXPORT_FORMAT_VERSION;
  exportedAt: number;
  calendars: ExportedCalendarV2[];
};

export type CalendarInputV1 = {
  name: string;
  colorTheme: string;
  position?: number;
  habits: Array<{ name: string; position?: number; timerDuration?: number }>;
};

/** Completions keyed by habit *stable ID* (not by name) — that's the fix STR-02 lands. */
export type CompletionsById = Record<string, ExportedCompletion[]>;

/**
 * Build a complete v2 export from the two legacy query shapes
 * (exportCalendarsAndHabits + a completions map). In STR-02 the completions map
 * switches from `encodeURIComponent(name)` keys to habit stable IDs.
 */
export function buildV2Export(
  calendars: CalendarInputV1[],
  completionsById: CompletionsById,
  exportedAt: number
): ExportFileV2 {
  return {
    $schema: SCHEMA_ID,
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt,
    calendars: calendars.map((calendar) => {
      const stableId = calendarStableId(calendar.name, calendar.colorTheme, calendar.position);
      return {
        stableId,
        name: calendar.name,
        colorTheme: calendar.colorTheme,
        position: calendar.position,
        habits: calendar.habits.map((habit) => ({
          stableId: habitStableId(stableId, habit.name, habit.position),
          name: habit.name,
          position: habit.position,
          timerDuration: habit.timerDuration,
          completions: completionsById[habitStableId(stableId, habit.name, habit.position)] ?? [],
        })),
      };
    }),
  };
}

/** Runtime guard for import: v1 files lack formatVersion; anything else must claim v2. */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- I/O boundary: raw JSON from a user-selected file
export function parseExportFile(raw: unknown): ExportFileV2 | { legacyV1: true; data: unknown } {
  if (
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- decoding untrusted JSON at its I/O boundary
    typeof raw === "object" &&
    raw !== null &&
    "formatVersion" in raw &&
    raw.formatVersion === EXPORT_FORMAT_VERSION
  ) {
    // SAFETY: only the formatVersion tag is verified; the body is trusted to match the v2 shape the exporter writes.
    return raw as ExportFileV2;
  }
  return { legacyV1: true, data: raw };
}
