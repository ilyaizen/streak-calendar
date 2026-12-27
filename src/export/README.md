# Export format v2 — schema proposal (STR-01)

Fixes the audit finding (2026-09-16): `convex/calendar_sync.ts:71-94` groups exported
completions by habit NAME and `src/hooks/use-import-export.ts:68-75` assigns that
merged group to every same-named habit, so two habits named "Stretch" in different
calendars (or the same calendar) collide and cross-contaminate on import.

## Root cause

Exports key completion history by `encodeURIComponent(habit.name)`. Name is not a
stable or unique key: it survives neither rename, duplicate names, nor multi-calendar
layouts. Import then matches habits by name again, doubling the error.

## v2 schema

```jsonc
{
  "$schema": "streak-calendar/export",
  "formatVersion": 2,
  "exportedAt": 1730000000000, // epoch ms
  "calendars": [
    {
      "stableId": "cal:<24 base64url chars>",
      "name": "Work",
      "colorTheme": "blue",
      "position": 1,
      "habits": [
        {
          "stableId": "hab:<24 base64url chars>", // unique across the whole file
          "name": "Stretch",
          "position": 1,
          "timerDuration": 300,
          "completions": [{ "completedAt": 1730001000000, "tz": "Europe/Berlin" }],
        },
      ],
    },
  ],
}
```

## Stable ID design

- Derived at export time with SHA-256 over **length-prefixed parts** (prevents
  `["a","bc"]` vs `["ab","c"]` collisions), truncated to 12 bytes / 24 base64url chars.
- Calendar: `cal:` + sha256(name, colorTheme, position).
- Habit: `hab:` + sha256(parentCalendarStableId, name, position). Same-named habits
  in different calendars differ by the calendar prefix; same-named habits in one
  calendar differ by position.
- Deterministic across machines/accounts, unlike Convex `_id` — suitable for
  restore into a fresh account (STR-04).

## Import rules

- `formatVersion === 2` → match calendars/habits by `stableId`, falling back to
  name matching only for v1 migration (STR-02).
- No `formatVersion` → legacy v1 file; use the existing name-matched path unchanged.
- Unmatched stable IDs must yield empty history — never another habit's history.

## Implementation

`src/export/export-format.ts` (types, `calendarStableId`, `habitStableId`,
`buildV2Export`, `parseExportFile`). Fixture + tests:
`src/export/same-name-habits.test.ts`. NOT yet wired: `calendar_sync.ts` and
`use-import-export.ts` are untouched (STR-02 landed separately: failed history
retrieval now surfaces an error toast instead of exporting a plausible-empty
file; STR-04 landed chunked completion import with progress/retry and
partitioned caps; the v2 wire-up itself remains open in another slice).
