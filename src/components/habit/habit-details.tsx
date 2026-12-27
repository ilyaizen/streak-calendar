"use client";

import { useBillingErrorToast } from "@/components/billing/billing-error-toast";
import { CalendarLockProvider, ReadOnlyBadge, useIsCalendarLocked } from "@/components/calendar/calendar-lock";
import { HabitActivityCalendar } from "@/components/habit/details/habit-activity-calendar";
import { HabitBackNavigation } from "@/components/habit/details/habit-back-navigation";
import { HabitDeleteDialog } from "@/components/habit/details/habit-delete-dialog";
import { HabitEditForm } from "@/components/habit/details/habit-edit-form";
import { HabitStatistics } from "@/components/habit/details/habit-statistics";
import { SingleMonthCalendar } from "@/components/habit/details/single-month-calendar";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "@/i18n/routing";
import { useMutation, useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";

import { api } from "@server/convex/_generated/api";
import { Id } from "@server/convex/_generated/dataModel";
import {
  DAY_QUERY_MARGIN_MS,
  addDays,
  completionDayKey,
  currentTimeZone,
  dayEndMs,
  dayStartMs,
} from "@server/convex/lib/local_day";
import { useTodayKey } from "@/hooks/use-today-key";
import { completionTimeForDay } from "@/utils/completion-utils";

/**
 * HabitDetails Component
 * A comprehensive view for managing and displaying habit details including:
 * - Activity calendar visualization
 * - Monthly statistics
 * - Habit editing capabilities
 * - Deletion functionality
 */

/**
 * Props interface for the HabitDetails component
 * @property habit - The habit object containing core habit data
 * @property calendar - The calendar object this habit belongs to
 * @property onDelete - Callback function triggered after successful habit deletion
 */
interface HabitDetailsProps {
  habit: {
    _id: Id<"habits">;
    name: string;
    timerDuration?: number;
    calendarId: Id<"calendars">;
    position?: number;
  };
  calendar: {
    _id: Id<"calendars">;
    name: string;
    colorTheme: string;
  };
  onDelete: () => void;
}

/**
 * Determines calendar visualization properties based on screen size
 * Uses window.matchMedia for responsive design
 * @returns Object containing blockSize, blockMargin, and showLabels settings
 */
function getCalendarSize() {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- SSR guard: detects the environment, does not narrow a value
  if (typeof window === "undefined")
    return {
      blockSize: 8,
      blockMargin: 2,
      showLabels: false,
    };

  const isLg = window.matchMedia("(min-width: 1024px)").matches;
  const isMd = window.matchMedia("(min-width: 768px)").matches;

  if (isLg) return { blockSize: 12, blockMargin: 2, showLabels: true };
  if (isMd) return { blockSize: 10, blockMargin: 2, showLabels: true };
  return { blockSize: 8, blockMargin: 1, showLabels: false };
}

export function HabitDetails({ habit, calendar }: HabitDetailsProps) {
  const t = useTranslations("dialogs.habit.details");
  // Core hooks and state management
  const router = useRouter();
  const { toast } = useToast();
  const tToast = useTranslations("toast");
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [name, setName] = useState(habit.name);
  const [timerDuration, setTimerDuration] = useState<number | undefined>(habit.timerDuration);
  const [selectedCalendarId, setSelectedCalendarId] = useState<Id<"calendars">>(habit.calendarId);
  const [position, setPosition] = useState<number>(habit.position ?? 1);
  const [calendarSize, setCalendarSize] = useState(getCalendarSize());

  // Convex API mutations and queries
  const updateHabit = useMutation(api.habits.update);
  const deleteHabit = useMutation(api.habits.remove);
  const markComplete = useMutation(api.habits.markComplete);
  const calendars = useQuery(api.calendars.list);
  const habits = useQuery(api.habits.list, { calendarId: selectedCalendarId });

  /**
   * Window resize handler to update calendar visualization
   * Ensures responsive design across different screen sizes
   */
  useEffect(() => {
    function handleResize() {
      setCalendarSize(getCalendarSize());
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /**
   * Calculate the date range for habit completions
   * Shows data for the last year up to current date
   */
  const todayKey = useTodayKey();
  const dayWindow = useMemo(() => {
    const tz = currentTimeZone();
    const startKey = addDays(todayKey, -365);
    return {
      startKey,
      todayKey,
      range: {
        startDate: dayStartMs(startKey, tz) - DAY_QUERY_MARGIN_MS,
        endDate: dayEndMs(todayKey, tz) + DAY_QUERY_MARGIN_MS,
      },
    };
  }, [todayKey]);

  const completions = useQuery(api.habits.getCompletions, dayWindow.range);

  /**
   * Processes completion data into a format suitable for calendar visualization
   * Maps dates to completion counts and assigns level (0-4) based on completion frequency
   */
  const calendarData = useMemo(() => {
    if (!completions?.completions) return [];

    const dates = new Map<string, number>();
    for (let key = dayWindow.startKey; key <= dayWindow.todayKey; key = addDays(key, 1)) {
      dates.set(key, 0);
    }

    completions.completions
      .filter((completion) => completion.habitId === habit._id)
      .forEach((completion) => {
        const date = completionDayKey(completion);
        if (dates.has(date)) {
          dates.set(date, (dates.get(date) || 0) + 1);
        }
      });

    return Array.from(dates).map(([date, count]) => {
      let level;
      if (count === 0) level = 0;
      else if (count === 1) level = 1;
      else if (count === 2) level = 2;
      else if (count === 3) level = 3;
      else level = 4;

      return {
        date,
        count,
        level,
      };
    });
  }, [completions, habit._id, dayWindow]);

  /**
   * Handles habit updates
   * Validates input and shows success/error toasts
   */
  const showBillingError = useBillingErrorToast();

  const handleSave = async () => {
    if (!name.trim()) return;
    try {
      await updateHabit({
        id: habit._id,
        name,
        timerDuration,
        calendarId: selectedCalendarId,
        position,
      });
      toast({ description: tToast("habit.updated") });
      router.push("/calendar");
    } catch (error) {
      if (showBillingError(error)) return;
      toast({
        description: tToast("habit.updateFailed", {
          message: error instanceof Error ? error.message : tToast("unknownError"),
        }),
        variant: "destructive",
      });
    }
  };

  /**
   * Handles habit deletion
   * Includes navigation and cleanup with error handling
   */
  const handleDelete = async () => {
    try {
      setShowDeleteAlert(false);
      router.replace("/calendar");
      await new Promise((resolve) => setTimeout(resolve, 0));
      await deleteHabit({ id: habit._id });
      toast({ description: tToast("habit.deleted"), variant: "destructive" });
    } catch (error) {
      toast({
        description: tToast("habit.deleteFailed", {
          message: error instanceof Error ? error.message : tToast("unknownError"),
        }),
        variant: "destructive",
      });
    }
  };

  const locked = useIsCalendarLocked(calendar._id);

  return (
    <CalendarLockProvider value={locked}>
      <HabitBackNavigation />

      {/* Habit header with name and timer duration */}
      <header className="flex flex-col items-center gap-3 pb-6 text-center">
        <h1 className="flex flex-wrap items-baseline justify-center gap-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          {name}
          {timerDuration && (
            <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-sm font-normal text-muted-foreground">
              {timerDuration}m
            </span>
          )}
        </h1>
        {locked && <ReadOnlyBadge />}
      </header>

      {/* Main content layout with responsive grid */}
      <div className="mx-auto w-full max-w-6xl space-y-8 md:space-y-6 lg:flex lg:items-start lg:justify-center lg:space-x-6 lg:space-y-0">
        {/* Single month calendar view */}
        <div className="mx-auto w-full max-w-[300px] lg:mx-0 lg:w-[300px]">
          <SingleMonthCalendar
            habit={habit}
            colorTheme={calendar.colorTheme}
            completions={completions?.completions ?? []}
            onToggle={async (habitId, date, count) => {
              try {
                await markComplete({ habitId, ...completionTimeForDay(date), count });
              } catch (error) {
                if (showBillingError(error)) return;
                toast({
                  description: t("updateFailed", {
                    message: error instanceof Error ? error.message : t("unknownError"),
                  }),
                  variant: "destructive",
                });
              }
            }}
          />
        </div>

        {/* Activity calendar and statistics section */}
        <div className="space-y-4">
          <HabitActivityCalendar
            calendarData={calendarData}
            completions={completions?.completions}
            calendarSize={calendarSize}
            colorTheme={calendar.colorTheme}
          />

          <HabitStatistics
            habitId={habit._id}
            colorTheme={calendar.colorTheme}
            completions={completions?.completions}
          />
        </div>
      </div>

      {/* Habit management forms and dialogs */}
      <HabitEditForm
        name={name}
        onNameChange={setName}
        timerDuration={timerDuration}
        onTimerDurationChange={setTimerDuration}
        selectedCalendarId={selectedCalendarId}
        onCalendarChange={setSelectedCalendarId}
        position={position}
        onPositionChange={setPosition}
        calendars={calendars}
        habits={habits}
        onSave={handleSave}
        onDelete={() => setShowDeleteAlert(true)}
      />

      <HabitDeleteDialog
        open={showDeleteAlert}
        onOpenChange={setShowDeleteAlert}
        onConfirm={handleDelete}
        habitName={name}
      />
    </CalendarLockProvider>
  );
}
