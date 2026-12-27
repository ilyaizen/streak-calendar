import { CalendarLockProvider } from "@/components/calendar/calendar-lock";
import { Button } from "@/components/ui/button";
import { CompleteControls } from "@/components/ui/complete-controls";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Id } from "@server/convex/_generated/dataModel";

import { MonthGridCalendar } from "./month-grid-view";
import { MonthRowStrip } from "./month-row-view";

/**
 * Habit list for the selected calendar. Each habit is a compact card with its
 * name, timer pill and +/- controls, followed by its month grid or day row.
 * Several habits sit side by side on desktop.
 */

type CalendarViewType = "monthRow" | "monthGrid";

interface CalendarItemProps {
  /** Whether the calendar is read-only on the current plan */
  locked: boolean;
  habits: Array<{
    _id: Id<"habits">;
    name: string;
    timerDuration?: number;
    position?: number;
  }>;
  /** Dates to display in the calendar */
  days: string[];
  completions: Array<{
    habitId: Id<"habits">;
    completedAt: number;
  }>;
  onAddHabit: () => void;
  onEditHabit: (habit: { _id: Id<"habits">; name: string; timerDuration?: number }) => void;
  onToggleHabit: (habitId: Id<"habits">, date: string, count: number) => Promise<void>;
  view: CalendarViewType;
  colorTheme: string;
}

export const CalendarItem = ({
  locked,
  habits,
  days,
  completions,
  onAddHabit,
  onEditHabit,
  onToggleHabit,
  view,
  colorTheme,
}: CalendarItemProps) => {
  const t = useTranslations("calendar");
  const [updating, setUpdating] = useState<{ habitId: Id<"habits">; date: string } | null>(null);

  const handleToggle = async (habitId: Id<"habits">, date: string, count: number) => {
    setUpdating({ habitId, date });
    try {
      await onToggleHabit(habitId, date, count);
    } finally {
      setUpdating(null);
    }
  };

  if (habits.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-6">
        <p className="text-sm text-muted-foreground">{t("emptyState.noHabits")}</p>
        <Button size="sm" disabled={locked} onClick={onAddHabit}>
          {t("controls.addHabit")}
        </Button>
      </div>
    );
  }

  const today = new Date().toISOString().split("T")[0];
  const sortedHabits = [...habits].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  return (
    <CalendarLockProvider value={locked}>
      <div className={cn("grid gap-4", sortedHabits.length > 1 && "md:grid-cols-2")}>
        {sortedHabits.map((habit) => {
          const todayCount = completions.filter(
            (c) =>
              c.habitId === habit._id &&
              new Date(c.completedAt).toISOString().split("T")[0] === today
          ).length;
          const updatingDate = updating?.habitId === habit._id ? updating.date : null;

          return (
            <section
              key={habit._id}
              aria-label={habit.name}
              className="flex min-w-0 flex-col gap-4 rounded-lg border bg-background p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <h3 className="min-w-0 truncate text-base font-medium">
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => onEditHabit(habit)}
                      className={`rounded-sm underline decoration-wavy decoration-2 hover:text-muted-foreground hover:no-underline focus-visible:outline-2 focus-visible:outline-ring disabled:no-underline ${colorTheme.replace(
                        "bg-",
                        "decoration-"
                      )}/60`}
                    >
                      {habit.name}
                    </button>
                  </h3>
                  {habit.timerDuration && (
                    <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 font-mono text-xs text-muted-foreground">
                      {habit.timerDuration}m
                    </span>
                  )}
                </div>
                <CompleteControls
                  count={todayCount}
                  onIncrement={() => handleToggle(habit._id, today, todayCount + 1)}
                  onDecrement={() => handleToggle(habit._id, today, todayCount - 1)}
                  variant="default"
                  habitId={habit._id}
                  timerDuration={habit.timerDuration}
                  habitName={habit.name}
                  disabled={updating?.habitId === habit._id}
                />
              </div>
              {view === "monthRow" ? (
                <MonthRowStrip
                  habitId={habit._id}
                  color={colorTheme}
                  days={days}
                  completions={completions}
                  onToggle={handleToggle}
                  updatingDate={updatingDate}
                />
              ) : (
                <MonthGridCalendar
                  habitId={habit._id}
                  color={colorTheme}
                  days={days}
                  completions={completions}
                  onToggle={handleToggle}
                  updatingDate={updatingDate}
                />
              )}
            </section>
          );
        })}
      </div>
    </CalendarLockProvider>
  );
};
