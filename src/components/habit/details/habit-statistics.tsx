"use client";

import { Card } from "@/components/ui/card";
import NumberFlow from "@number-flow/react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { Id } from "@server/convex/_generated/dataModel";
import {
  addDays,
  completionDayKey,
  dayIndex,
} from "@server/convex/lib/local_day";
import { useTodayKey } from "@/hooks/use-today-key";
import { habitDayKeys } from "@/utils/completion-utils";

import { HabitAnalytics } from "./habit-analytics";

/**
 * HabitStatistics Component
 * Displays statistical information about a habit's completion patterns including:
 * - Current streak
 * - Days since last completion (off streak)
 * - Monthly completions
 * - Total completions
 * Also renders a visual analytics component for the habit data
 */

interface HabitStatisticsProps {
  habitId: Id<"habits">;
  colorTheme: string;
  completions:
    | Array<{
        habitId: Id<"habits">;
        completedAt: number;
      }>
    | undefined;
}

export function HabitStatistics({ habitId, colorTheme, completions }: HabitStatisticsProps) {
  const t = useTranslations("dialogs.habit.details.statistics");
  const reduceMotion = useReducedMotion();
  // Calculate total number of times this habit was completed
  const totalCompletions = completions?.filter((c) => c.habitId === habitId).length ?? 0;

  // Calculate completions for the current month only
  const todayKey = useTodayKey();
  const thisMonthCompletions =
    completions?.filter(
      (c) => c.habitId === habitId && completionDayKey(c).startsWith(todayKey.slice(0, 7))
    ).length ?? 0;

  /**
   * Calculates the current streak of consecutive days the habit was completed
   * A streak is broken if:
   * 1. No completions exist
   * 2. Neither today nor yesterday has a completion
   * 3. There's a gap of more than 1 day between completions
   */
  const currentStreak = (() => {
    if (!completions) return 0;

    const uniqueDates = habitDayKeys(completions, habitId);
    if (uniqueDates.length === 0) return 0;

    const today = todayKey;
    const yesterday = addDays(today, -1);

    // Break streak if neither today nor yesterday has a completion
    if (!uniqueDates.includes(today) && !uniqueDates.includes(yesterday)) {
      return 0;
    }

    // Count consecutive days backwards from the most recent completion
    let streak = 0;
    for (let i = uniqueDates.length - 1; i >= 0; i--) {
      if (i < uniqueDates.length - 1) {
        const dayDiff = dayIndex(uniqueDates[i + 1]) - dayIndex(uniqueDates[i]);

        // Break if there's a gap larger than 1 day
        if (dayDiff > 1) break;
      }

      streak++;
    }

    return streak;
  })();

  /**
   * Calculates the number of days since the last habit completion
   * If there's a current streak or no completions, starts counting from the beginning of the month
   */
  const offStreak = (() => {
    if (!completions || currentStreak > 0) return 0;

    const dates = habitDayKeys(completions, habitId);
    const today = todayKey;

    // If no completions exist, count days since start of month
    if (dates.length === 0) {
      return dayIndex(today) - dayIndex(`${today.slice(0, 8)}01`) + 1;
    }

    // Calculate days since last completion
    return dayIndex(today) - dayIndex(dates[dates.length - 1]);
  })();

  return (
    <div className="flex flex-col gap-8">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.5 }}
      >
        <Card className="w-full border p-2 shadow-edge">
          <div className="p-4">
            <h2 className="mb-4 text-lg font-semibold">{t("title")}</h2>
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-lg bg-secondary p-4">
                <dt className="text-sm text-muted-foreground">{t("currentStreak")}</dt>
                <dd className="font-mono text-3xl font-semibold tabular-nums">
                  <NumberFlow value={currentStreak} />
                </dd>
              </div>
              <div className="rounded-lg bg-secondary p-4">
                <dt className="text-sm text-muted-foreground">{t("offDays")}</dt>
                <dd className="font-mono text-3xl font-semibold tabular-nums">
                  <NumberFlow value={offStreak} />
                </dd>
              </div>
              <div className="rounded-lg bg-secondary p-4">
                <dt className="text-sm text-muted-foreground">{t("thisMonth")}</dt>
                <dd className="font-mono text-3xl font-semibold tabular-nums">
                  <NumberFlow value={thisMonthCompletions} />
                </dd>
              </div>
              <div className="rounded-lg bg-secondary p-4">
                <dt className="text-sm text-muted-foreground">{t("totalCompletions")}</dt>
                <dd className="font-mono text-3xl font-semibold tabular-nums">
                  <NumberFlow value={totalCompletions} />
                </dd>
              </div>
            </dl>

            {/* Visual analytics section */}

            <HabitAnalytics
              colorTheme={colorTheme}
              completions={completions?.filter((c) => c.habitId === habitId)}
            />
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
