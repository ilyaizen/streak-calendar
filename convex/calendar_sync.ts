import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";

import { Id } from "./_generated/dataModel";
import { assertValidTimeZone } from "./lib/local_day";
import { assertCalendarWritable, assertCanAddCalendars, loadCalendarState } from "./entitlements";
import { mutation, query } from "./_generated/server";

/**
 * Exports all user's calendars with their habits and completions.
 * Structure:
 * {
 *   calendars: [{
 *     name: string,
 *     colorTheme: string,
 *     habits: [{
 *       name: string,
 *       completions: [{ completedAt: number }]
 *     }]
 *   }]
 * }
 */

export const exportCalendarsAndHabits = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const calendars = await ctx.db
      .query("calendars")
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();

    const allHabits = await ctx.db
      .query("habits")
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();

    // Build the export structure without _id fields
    const exportedCalendars = calendars.map((calendar) => {
      const calendarHabits = allHabits.filter((h) => h.calendarId === calendar._id);
      const exportedHabits = calendarHabits.map((habit) => ({
        name: habit.name,
        position: habit.position,
        timerDuration: habit.timerDuration,
        completions: [], // Will be filled by exportCompletions
      }));

      return {
        name: calendar.name,
        colorTheme: calendar.colorTheme,
        position: calendar.position,
        habits: exportedHabits,
      };
    });

    return { calendars: exportedCalendars };
  },
});

export const exportCompletions = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { completionsByHabit: {} };

    try {
      // Get all habits first to map IDs to names
      const habits = await ctx.db
        .query("habits")
        .filter((q) => q.eq(q.field("userId"), userId))
        .collect();

      const habitIdToName = new Map(habits.map((h) => [h._id, h.name]));

      // Get all completions
      const completions = await ctx.db
        .query("completions")
        .withIndex("by_user_and_date", (q) => q.eq("userId", userId))
        .collect();

      // Group completions by habit name
      const completionsByHabit = new Map();
      for (const completion of completions) {
        const habitName = habitIdToName.get(completion.habitId);
        if (!habitName) continue;

        const encodedName = encodeURIComponent(habitName);
        const habitCompletions = completionsByHabit.get(encodedName) || [];
        habitCompletions.push({ completedAt: completion.completedAt, tz: completion.tz });
        completionsByHabit.set(encodedName, habitCompletions);
      }

      return { completionsByHabit: Object.fromEntries(completionsByHabit) };
    } catch (error) {
      console.error("Error in exportCompletions:", error);
      return { completionsByHabit: {} };
    }
  },
});

const completionArg = v.object({ completedAt: v.number(), tz: v.optional(v.string()) });

/** Validates each imported zone and keeps the instant and zone pair. */
function toImportedCompletions(completions: Array<{ completedAt: number; tz?: string }>) {
  return completions.map((c) => {
    assertValidTimeZone(c.tz);
    return { completedAt: c.completedAt, tz: c.tz };
  });
}

/**
 * Imports calendar data with habits and completions.
 * For existing calendars (matched by name):
 * - Updates the calendar's color theme
 * - Adds new habits or updates existing ones
 * - Completion history is NOT written here. The mutation returns per-habit
 *   IDs + timestamps and the client drives `importCompletionsChunk` slice by
 *   slice (STR-04: chunked restore with progress/retry), so large accounts
 *   round-trip instead of being rejected by the completions cap.
 *
 * For new calendars:
 * - Creates the calendar (with all habits) first; history fills in via chunks.
 */
export const importData = mutation({
  args: {
    data: v.object({
      calendars: v.array(
        v.object({
          name: v.string(),
          colorTheme: v.string(),
          position: v.optional(v.number()),
          habits: v.array(
            v.object({
              name: v.string(),
              timerDuration: v.optional(v.number()),
              position: v.optional(v.number()),
              completions: v.array(completionArg),
            })
          ),
        })
      ),
    }),
  },
  returns: v.object({
    habits: v.array(
      v.object({
        habitId: v.id("habits"),
        completions: v.array(completionArg),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Not authenticated");

    // Shape ceilings only (AGENTS.md import caps). The completions threshold is
    // enforced in the chunked writer below — an over-cap file is partitioned,
    // not rejected.
    if (args.data.calendars.length > 50) throw new Error("Too many calendars (max 50)");
    const totalHabits = args.data.calendars.reduce((sum, c) => sum + c.habits.length, 0);
    if (totalHabits > 200) throw new Error("Too many habits (max 200)");

    // Clean the input data to only use fields we need
    const cleanedCalendars = args.data.calendars.map((calendar) => ({
      ...calendar,
      habits: calendar.habits.map((habit) => ({
        name: habit.name,
        timerDuration: "timerDuration" in habit ? habit.timerDuration : undefined,
        position: "position" in habit ? habit.position : undefined,
        completions: "completions" in habit ? habit.completions : [],
      })),
    }));

    const state = await loadCalendarState(ctx, userId);
    const existingCalendars = state.calendars;

    // Calendars matched by name are updated in place; the rest are created.
    const newCalendarCount = cleanedCalendars.filter(
      (calendar) => !existingCalendars.some((existing) => existing.name === calendar.name)
    ).length;
    assertCanAddCalendars(state, newCalendarCount);

    // Continue with the rest of the import using cleanedCalendars
    const sortedCalendars = [...cleanedCalendars].sort(
      (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity)
    );

    const importedHabits: Array<{
      habitId: Id<"habits">;
      completions: Array<{ completedAt: number; tz?: string }>;
    }> = [];

    for (const calendarData of sortedCalendars) {
      const existingCalendar = existingCalendars.find((cal) => cal.name === calendarData.name);
      const calendarId = existingCalendar?._id;

      if (calendarId) {
        // Update existing calendar
        assertCalendarWritable(state, calendarId);
        await ctx.db.patch(calendarId, {
          colorTheme: calendarData.colorTheme,
          position: calendarData.position,
        });

        const existingHabits = await ctx.db
          .query("habits")
          .filter((q) => q.eq(q.field("calendarId"), calendarId))
          .collect();

        const sortedHabits = [...calendarData.habits].sort(
          (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity)
        );

        for (const habitData of sortedHabits) {
          const { name, completions, timerDuration, position } = habitData;

          const existingHabit = existingHabits.find((h) => h.name === name);
          let habitId: Id<"habits">;

          if (existingHabit) {
            habitId = existingHabit._id;
            await ctx.db.patch(habitId, {
              position: position ?? existingHabits.indexOf(existingHabit) + 1,
              timerDuration,
            });
          } else {
            habitId = await ctx.db.insert("habits", {
              name,
              userId,
              calendarId,
              timerDuration,
              position: position ?? existingHabits.length + 1,
            });
          }

          if (completions.length > 0) {
            importedHabits.push({
              habitId,
              completions: toImportedCompletions(completions),
            });
          }
        }
      } else {
        // Create new calendar
        const newCalendarId = await ctx.db.insert("calendars", {
          name: calendarData.name,
          userId,
          colorTheme: calendarData.colorTheme,
          position: calendarData.position ?? existingCalendars.length + 1,
        });

        const sortedHabits = [...calendarData.habits].sort(
          (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity)
        );

        for (const habitData of sortedHabits) {
          const { name, timerDuration, position } = habitData;

          const habitId = await ctx.db.insert("habits", {
            name,
            userId,
            calendarId: newCalendarId,
            timerDuration,
            position: position ?? calendarData.habits.indexOf(habitData) + 1,
          });

          if (habitData.completions.length > 0) {
            importedHabits.push({
              habitId,
              completions: toImportedCompletions(habitData.completions),
            });
          }
        }
      }
    }

    return { habits: importedHabits };
  },
});

/**
 * Upper bound on completion rows accepted per chunk call. The client slices
 * before calling; anything over this cap is rejected (STR-04: partitioned
 * import behind the cap, never an unbounded single-transaction write).
 */
const COMPLETIONS_PER_CHUNK = 1000;

/**
 * Writes at most COMPLETIONS_PER_CHUNK completion rows for ONE habit per call.
 * The client drives this mutation in a loop with progress and bounded retry.
 * Public (called from the client bundle) but safe: the habit must exist and
 * belong to the CALLER'S authenticated subject — the userId written into every
 * row comes from getAuthUserId(ctx), never from the client.
 */
export const importCompletionsChunk = mutation({
  args: {
    habitId: v.id("habits"),
    completions: v.array(completionArg),
  },
  returns: v.object({
    imported: v.number(),
    hasMore: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Not authenticated");

    // Verify the habit still exists and belongs to the caller — a concurrent
    // cascade delete would otherwise orphan the chunk.
    const habit = await ctx.db.get(args.habitId);
    if (!habit || habit.userId !== userId) {
      throw new Error("Habit not found");
    }

    const state = await loadCalendarState(ctx, userId);
    assertCalendarWritable(state, habit.calendarId);

    if (args.completions.length > COMPLETIONS_PER_CHUNK) {
      throw new Error(`Chunk too large (max ${COMPLETIONS_PER_CHUNK} completions per call)`);
    }
    if (args.completions.length === 0) return { imported: 0, hasMore: false };

    const existingForHabit = await ctx.db
      .query("completions")
      .withIndex("by_habit", (q) => q.eq("habitId", args.habitId))
      .collect();
    const existingTimes = new Set(existingForHabit.map((c) => c.completedAt));

    const fresh = args.completions.filter((c) => !existingTimes.has(c.completedAt));
    await Promise.all(
      fresh.map((c) => {
        assertValidTimeZone(c.tz);
        return ctx.db.insert("completions", {
          habitId: args.habitId,
          userId,
          completedAt: c.completedAt,
          tz: c.tz,
        });
      })
    );

    return { imported: fresh.length, hasMore: false };
  },
});
