import { useMobile } from "@/hooks/use-mobile";
import { getCompletionCount } from "@/utils/completion-utils";
import { format } from "date-fns";
import { useTranslations } from "next-intl";
import { WEEKDAY_KEYS, monthNameKey } from "@/i18n/keys";

import { Id } from "@server/convex/_generated/dataModel";
import { parseDayKey } from "@server/convex/lib/local_day";

import { DayCell } from "./day-cell";

/**
 * Month grid for one habit: one or more months of 7-column day cells.
 * Renders a single column on mobile and up to three months (wrapping) on desktop.
 */

interface MonthGridCalendarProps {
  habitId: Id<"habits">;
  /** Color theme class for completed cells */
  color: string;
  /** Dates shown as interactive cells; months outside this window render disabled */
  days: string[];
  completions: Array<{
    habitId: Id<"habits">;
    completedAt: number;
  }>;
  onToggle: (habitId: Id<"habits">, date: string, count: number) => Promise<void>;
  /** Date currently being saved for this habit, if any */
  updatingDate: string | null;
}

export function MonthGridCalendar({
  habitId,
  color,
  days,
  completions,
  onToggle,
  updatingDate,
}: MonthGridCalendarProps) {
  const isMobile = useMobile();
  const t = useTranslations("calendar");

  // Calculate months to display based on the most recent date
  const mostRecentDate = new Date(Math.max(...days.map((d) => parseDayKey(d).getTime())));
  const months: Record<string, string[]> = {};
  const monthsToShow = isMobile ? 1 : 3;

  for (let i = 0; i < monthsToShow; i++) {
    const currentDate = new Date(mostRecentDate.getFullYear(), mostRecentDate.getMonth() - i, 1);
    const monthKey = format(currentDate, "yyyy-MM");
    const daysInMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0
    ).getDate();

    months[monthKey] = Array.from({ length: daysInMonth }, (_, j) => {
      const day = new Date(currentDate.getFullYear(), currentDate.getMonth(), j + 1);
      return format(day, "yyyy-MM-dd");
    });
  }

  const sortedMonths = Object.entries(months).sort(([a], [b]) => a.localeCompare(b));
  const dayLabels = WEEKDAY_KEYS.map((d) => t(`weekDays.${d}`));

  return (
    <div className="flex flex-wrap gap-x-6 gap-y-6">
      {sortedMonths.map(([monthKey, monthDays]) => {
        const firstDay = parseDayKey(monthDays[0]);
        const lastDay = parseDayKey(monthDays[monthDays.length - 1]);
        const startPadding = firstDay.getDay();
        const endPadding = 6 - lastDay.getDay();
        const monthName = t(`monthNames.${monthNameKey(firstDay)}`);
        const year = format(firstDay, "yyyy");

        return (
          <div key={monthKey} className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">{`${monthName} ${year}`}</h4>
            <div className="grid grid-cols-7 gap-px">
              {dayLabels.map((label) => (
                <div key={label} className="text-center text-xs text-muted-foreground">
                  {label}
                </div>
              ))}
              {Array.from({ length: startPadding }, (_, index) => (
                <div key={`empty-start-${index}`} aria-hidden className="h-[40px] w-[40px]" />
              ))}
              {monthDays.map((dateStr) => {
                const isInRange = days.includes(dateStr);
                const count = isInRange ? getCompletionCount(dateStr, habitId, completions) : 0;

                return (
                  <div key={dateStr} className="h-[40px] w-[40px] p-0">
                    <div className="h-full w-full">
                      <DayCell
                        habitId={habitId}
                        date={dateStr}
                        count={count}
                        onCountChange={(newCount) => onToggle(habitId, dateStr, newCount)}
                        colorClass={color}
                        size="large"
                        disabled={!isInRange}
                        isUpdating={updatingDate === dateStr}
                      />
                    </div>
                  </div>
                );
              })}
              {Array.from({ length: endPadding }, (_, index) => (
                <div key={`empty-end-${index}`} aria-hidden className="h-[40px] w-[40px]" />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
