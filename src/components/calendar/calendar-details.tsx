"use client";

import { useBillingErrorToast } from "@/components/billing/billing-error-toast";
import { CalendarLockProvider, ReadOnlyBadge, useIsCalendarLocked } from "@/components/calendar/calendar-lock";
import { CalendarBackNavigation } from "@/components/calendar/details/calendar-back-navigation";
import { CalendarDeleteDialog } from "@/components/calendar/details/calendar-delete-dialog";
import { CalendarEditForm } from "@/components/calendar/details/calendar-edit-form";
import { CalendarHabitsList } from "@/components/calendar/details/calendar-habits-list";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "@/i18n/routing";
import { useMutation, useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { api } from "@server/convex/_generated/api";
import { Id } from "@server/convex/_generated/dataModel";

interface CalendarDetailsProps {
  calendarId: Id<"calendars">;
}

export function CalendarDetails({ calendarId }: CalendarDetailsProps) {
  const router = useRouter();
  const { toast } = useToast();
  const tToast = useTranslations("toast");
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);

  // Fetch calendar and associated data
  const calendars = useQuery(api.calendars.list);
  const calendar = calendars?.find((c) => c._id === calendarId);
  const habits = useQuery(api.habits.list, { calendarId });

  // State for form fields, re-synced during render when the calendar record changes
  const [syncedCalendar, setSyncedCalendar] = useState(calendar);
  const [name, setName] = useState(calendar?.name ?? "");
  const [colorTheme, setColorTheme] = useState(calendar?.colorTheme ?? "bg-red-500");
  const [position, setPosition] = useState<number>(calendar?.position ?? 1);

  if (calendar !== syncedCalendar) {
    setSyncedCalendar(calendar);
    if (calendar) {
      setName(calendar.name);
      setColorTheme(calendar.colorTheme);
      setPosition(calendar.position ?? 1);
    }
  }

  // Sort calendars by position to ensure correct order
  const sortedCalendars =
    calendars?.slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0)) ?? [];

  // Mutations
  const updateCalendar = useMutation(api.calendars.update);
  const deleteCalendar = useMutation(api.calendars.remove);

  const locked = useIsCalendarLocked(calendarId);
  const showBillingError = useBillingErrorToast();

  if (!calendar) return null;

  const handleSave = async () => {
    if (!name.trim()) return;
    try {
      await updateCalendar({
        id: calendarId,
        name,
        colorTheme,
        position,
      });
      toast({ description: tToast("calendar.updated") });
      router.push("/calendar");
    } catch (error) {
      if (showBillingError(error)) return;
      toast({
        description: tToast("calendar.updateFailed", {
          message: error instanceof Error ? error.message : tToast("unknownError"),
        }),
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    try {
      setShowDeleteAlert(false);
      router.replace("/calendar");
      await new Promise((resolve) => setTimeout(resolve, 0));
      await deleteCalendar({ id: calendarId });
      toast({ description: tToast("calendar.deleted"), variant: "destructive" });
    } catch (error) {
      toast({
        description: tToast("calendar.deleteFailed", {
          message: error instanceof Error ? error.message : tToast("unknownError"),
        }),
        variant: "destructive",
      });
    }
  };

  return (
    <CalendarLockProvider value={locked}>
    <div className="mx-auto w-full max-w-3xl">
      <CalendarBackNavigation />

      <header className="flex flex-col items-center gap-3 pb-6 text-center">
        <span aria-hidden="true" className={`h-3 w-3 rounded-full ${colorTheme}`} />
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{name}</h1>
        {locked && <ReadOnlyBadge />}
      </header>

      <CalendarHabitsList habits={habits} />

      <CalendarEditForm
        name={name}
        onNameChange={setName}
        colorTheme={colorTheme}
        onColorThemeChange={setColorTheme}
        position={position}
        onPositionChange={setPosition}
        totalCalendars={sortedCalendars.length}
        onSave={handleSave}
        onDelete={() => setShowDeleteAlert(true)}
      />

      <CalendarDeleteDialog
        open={showDeleteAlert}
        onOpenChange={setShowDeleteAlert}
        onConfirm={handleDelete}
        calendarName={name}
      />
    </div>
    </CalendarLockProvider>
  );
}
