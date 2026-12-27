import { getCompletionCount } from "@/utils/completion-utils";
import { useLocale, useTranslations } from "next-intl";
import { weekdayKey } from "@/i18n/keys";
import { useEffect, useRef } from "react";

import { Id } from "@server/convex/_generated/dataModel";
import { parseDayKey } from "@server/convex/lib/local_day";

import { DayCell } from "./day-cell";

/**
 * Row strip for one habit: days laid out left to right, newest at the end.
 * Scrolls horizontally inside its card and starts scrolled to today.
 */

interface MonthRowStripProps {
  habitId: Id<"habits">;
  /** Color theme class for completed cells */
  color: string;
  /** Dates to display, oldest first */
  days: string[];
  completions: Array<{
    habitId: Id<"habits">;
    completedAt: number;
  }>;
  onToggle: (habitId: Id<"habits">, date: string, count: number) => Promise<void>;
  /** Date currently being saved for this habit, if any */
  updatingDate: string | null;
}

export function MonthRowStrip({
  habitId,
  color,
  days,
  completions,
  onToggle,
  updatingDate,
}: MonthRowStripProps) {
  const locale = useLocale();
  const t = useTranslations("calendar");
  const scrollRef = useRef<HTMLDivElement>(null);
  const isRTL = ["he", "ar"].includes(locale);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = isRTL ? -el.scrollWidth : el.scrollWidth;
  }, [days.length, isRTL]);

  return (
    <div ref={scrollRef} className="overflow-x-auto pb-1">
      <div className="flex w-max gap-px">
        {days.map((date) => {
          const dayOfWeek = weekdayKey(parseDayKey(date));
          return (
            <div key={date} className="flex w-6 flex-col items-center gap-1">
              <span className="text-[10px] font-medium text-muted-foreground">
                {t(`weekDaysShort.${dayOfWeek}`)}
              </span>
              <DayCell
                habitId={habitId}
                date={date}
                count={getCompletionCount(date, habitId, completions)}
                onCountChange={(newCount) => onToggle(habitId, date, newCount)}
                colorClass={color}
                size="small"
                isUpdating={updatingDate === date}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
