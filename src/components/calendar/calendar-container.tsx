import { useBillingErrorToast } from "@/components/billing/billing-error-toast";
import { NewCalendarDialog, NewHabitDialog } from "@/components/calendar/calendar-dialogs";
import { CalendarItem } from "@/components/calendar/calendar-item";
import { CalendarSwitcher, getCalendarColorClass } from "@/components/calendar/calendar-switcher";
import { ReadOnlyBadge } from "@/components/calendar/calendar-lock";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ViewControls } from "@/components/ui/view-controls";
import { useDialogState } from "@/hooks/use-dialog-state";
import { toast } from "@/hooks/use-toast";
import { useToastMessages } from "@/hooks/use-toast-messages";
import { useRouter } from "@/i18n/routing";
import { api } from "@server/convex/_generated/api";
import { Calendar, Completion, Day, Habit, Id } from "@/types";
import { useQuery } from "convex/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PlusCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";

import { CalendarSkeletons } from "./calendar-skeletons";

/**
 * Calendar page body: a pill switcher with one calendar shown at a time in a sheet.
 * The sheet has the calendar title with its actions on the right, then the habit list.
 * The selected calendar is remembered in local storage.
 */

const MotionCard = motion(Card);

const SELECTED_CALENDAR_KEY = "streak-calendar:selected-calendar";

type CalendarView = "monthRow" | "monthGrid";

interface CalendarData {
  handleAddCalendar: (name: string, color: string) => Promise<void>;
  handleAddHabit: (
    name: string,
    calendarId: Id<"calendars">,
    timerDuration?: number
  ) => Promise<void>;
  handleToggleHabit: (habitId: Id<"habits">, date: string, count: number) => Promise<void>;
}

interface CalendarContainerProps {
  calendarView: CalendarView;
  calendars: Calendar[];
  completions: Completion[];
  days: Day[];
  habits: Habit[];
  monthViewData: CalendarData;
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  isLoading?: boolean;
}

function readStoredCalendarId(): string | null {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- SSR guard: detects the environment, does not narrow a value
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(SELECTED_CALENDAR_KEY);
  } catch {
    return null;
  }
}

function storeCalendarId(id: string) {
  try {
    window.localStorage.setItem(SELECTED_CALENDAR_KEY, id);
  } catch {
    // Storage unavailable (private mode): the selection just is not remembered.
  }
}

/**
 * Empty state shown when no calendars exist
 */
function EmptyState({ monthViewData }: { monthViewData: CalendarData }) {
  const t = useTranslations("calendar.container");
  const { state, openNewCalendar, updateCalendarName, updateCalendarColor, resetCalendarState } =
    useDialogState();
  const toastMessages = useToastMessages();
  const tToast = useTranslations("toast");
  const showBillingError = useBillingErrorToast();

  const handleAddCalendar = useCallback(async () => {
    const { name, color } = state.calendar;
    if (!name.trim()) return;

    try {
      await monthViewData.handleAddCalendar(name, color);
      toastMessages.calendar.created();
      resetCalendarState();
    } catch (error) {
      if (showBillingError(error)) return;
      console.error(error);
      toast({ variant: "destructive", description: tToast("calendar.createFailed") });
    }
  }, [monthViewData, state.calendar, toastMessages, resetCalendarState, showBillingError, tToast]);

  return (
    <Card className="flex flex-col items-start gap-4 p-6 shadow-edge">
      <p className="text-sm text-muted-foreground">{t("emptyState.noCalendars")}</p>
      <Button variant="default" onClick={openNewCalendar}>
        <PlusCircle className="h-4 w-4" />
        {t("addCalendar")}
      </Button>
      <NewCalendarDialog
        isOpen={state.calendar.isNewOpen}
        onOpenChange={() => resetCalendarState()}
        name={state.calendar.name}
        onNameChange={updateCalendarName}
        color={state.calendar.color}
        onColorChange={updateCalendarColor}
        onSubmit={handleAddCalendar}
      />
    </Card>
  );
}

export function CalendarContainer({
  calendarView,
  calendars,
  completions,
  days,
  habits,
  monthViewData,
  view,
  onViewChange,
  isLoading = false,
}: CalendarContainerProps) {
  const reduceMotion = useReducedMotion();
  const tCalendar = useTranslations("calendar");
  const tToast = useTranslations("toast");
  const toastMessages = useToastMessages();
  const router = useRouter();
  const showBillingError = useBillingErrorToast();
  const billing = useQuery(api.billing.status);

  const sortedCalendars = useMemo(
    () => [...calendars].sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity)),
    [calendars]
  );
  const [storedId, setStoredId] = useState<string | null>(readStoredCalendarId);
  const selected = sortedCalendars.find((c) => c._id === storedId) ?? sortedCalendars[0];

  // Unloaded billing state counts as locked, matching useIsCalendarLocked
  const isLocked = (id: Id<"calendars">) =>
    billing === undefined || billing.lockedCalendarIds.includes(id);

  const {
    state,
    openNewCalendar,
    openNewHabit,
    updateCalendarName,
    updateCalendarColor,
    updateHabitName,
    updateHabitTimer,
    resetCalendarState,
    resetHabitState,
  } = useDialogState();

  const handleAddCalendar = useCallback(async () => {
    const { name, color } = state.calendar;
    if (!name.trim()) return;

    try {
      await monthViewData.handleAddCalendar(name, color);
      toastMessages.calendar.created();
      resetCalendarState();
    } catch (error) {
      if (showBillingError(error)) return;
      console.error(error);
      toast({ variant: "destructive", description: tToast("calendar.createFailed") });
    }
  }, [monthViewData, state.calendar, toastMessages, resetCalendarState, showBillingError, tToast]);

  const handleAddHabit = useCallback(async () => {
    const { name, timerDuration, selectedCalendar } = state.habit;
    if (!name.trim() || !selectedCalendar) return;

    try {
      await monthViewData.handleAddHabit(name, selectedCalendar._id, timerDuration);
      toastMessages.habit.created();
      resetHabitState();
    } catch (error) {
      if (showBillingError(error)) return;
      console.error(error);
      toast({ variant: "destructive", description: tToast("habit.createFailed") });
    }
  }, [monthViewData, state.habit, toastMessages, resetHabitState, showBillingError, tToast]);

  const handleToggleHabit = useCallback(
    async (habitId: Id<"habits">, date: string, count: number) => {
      await monthViewData.handleToggleHabit(habitId, date, count);
    },
    [monthViewData]
  );

  if (isLoading) {
    return <CalendarSkeletons view={view} />;
  }

  if (!selected) {
    return <EmptyState monthViewData={monthViewData} />;
  }

  const selectCalendar = (id: Id<"calendars">) => {
    setStoredId(id);
    storeCalendarId(id);
  };
  const locked = isLocked(selected._id);
  const colorTheme = getCalendarColorClass(selected.colorTheme);

  return (
    <>
      <div className="space-y-4">
        <CalendarSwitcher
          calendars={sortedCalendars}
          selectedId={selected._id}
          isLocked={isLocked}
          onSelect={selectCalendar}
          onNew={openNewCalendar}
        />

        <AnimatePresence mode="wait" initial={false}>
          <MotionCard
            key={`${selected._id}-${calendarView}`}
            className="space-y-6 p-4 shadow-edge sm:p-6"
            initial={reduceMotion ? false : { y: 12 }}
            animate={{ y: 0 }}
            exit={{ y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.3, ease: [0, 0.7, 0.1, 1] }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <h2 className="min-w-0">
                  <button
                    type="button"
                    onClick={() => router.push(`/calendars/${selected._id}`)}
                    className={`select-none truncate rounded-md px-1 text-2xl font-semibold underline decoration-wavy decoration-2 underline-offset-8 hover:text-muted-foreground hover:no-underline focus-visible:outline-2 focus-visible:outline-ring sm:text-3xl ${colorTheme.replace(
                      "bg-",
                      "decoration-"
                    )}/60`}
                  >
                    {selected.name}
                  </button>
                </h2>
                {locked && <ReadOnlyBadge />}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ViewControls calendarView={calendarView} onViewChange={onViewChange} />
                <Button
                  size="sm"
                  disabled={locked}
                  onClick={() => openNewHabit(selected)}
                >
                  <PlusCircle className="h-4 w-4" />
                  {tCalendar("controls.addHabit")}
                </Button>
              </div>
            </div>

            <CalendarItem
              locked={locked}
              habits={habits.filter((h) => h.calendarId === selected._id)}
              completions={completions}
              days={days}
              onAddHabit={() => openNewHabit(selected)}
              onEditHabit={(habit) => router.push(`/habits/${habit._id}`)}
              onToggleHabit={handleToggleHabit}
              view={view}
              colorTheme={colorTheme}
            />
          </MotionCard>
        </AnimatePresence>
      </div>

      <NewCalendarDialog
        isOpen={state.calendar.isNewOpen}
        onOpenChange={() => resetCalendarState()}
        name={state.calendar.name}
        onNameChange={updateCalendarName}
        color={state.calendar.color}
        onColorChange={updateCalendarColor}
        onSubmit={handleAddCalendar}
      />
      <NewHabitDialog
        isOpen={state.habit.isNewOpen}
        onOpenChange={() => resetHabitState()}
        name={state.habit.name}
        onNameChange={updateHabitName}
        timerDuration={state.habit.timerDuration}
        onTimerDurationChange={updateHabitTimer}
        onSubmit={handleAddHabit}
      />
    </>
  );
}
