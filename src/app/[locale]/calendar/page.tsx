"use client";

import { AuthenticationWrapper } from "@/components/authentication-wrapper";
import { BillingPanel } from "@/components/billing/billing-panel";
import { CalendarContainer } from "@/components/calendar/calendar-container";
import { ImportExport } from "@/components/calendar/import-export";
import { useCalendarData } from "@/hooks/use-calendar-data";
import { useDateRange } from "@/hooks/use-date-range";
import { useViewState } from "@/hooks/use-view-state";
import { memo, useMemo } from "react";

/**
 * Calendar Page Component
 * Renders the main calendar interface with support for month and year views.
 * Handles data fetching, view state management, and memoization for performance.
 */

// Memoize components to prevent unnecessary re-renders
const MemoizedCalendarContainer = memo(CalendarContainer);

export default function CalendarPage() {
  // Manage view state (monthRow/year) using custom hook
  const { view, setView } = useViewState();
  const isMonthView = view === "monthRow";

  // STR-03: the grid view renders 365 day cells, but completions were only
  // ever fetched for the 40-day row window — cells outside it rendered empty
  // even when the user had history there. Fetch now always covers the widest
  // visible range (the year window) so both views show real history.
  const monthData = useDateRange(40);
  const yearData = useDateRange(365);
  const viewData = useCalendarData(yearData.startDate, yearData.today);

  // Select appropriate days range based on current view
  const days = isMonthView ? monthData.days : yearData.days;

  // Memoize calendar data to prevent unnecessary re-renders
  const memoizedData = useMemo(
    () => ({
      calendars: viewData.calendars || [],
      habits: viewData.habits || [],
      completions: viewData.completions || [],
    }),
    [viewData.calendars, viewData.habits, viewData.completions]
  );

  // Show loading state only during initial data fetch
  const isLoading = !viewData.calendars || !viewData.habits || !viewData.completions;

  return (
    <div className="container mx-auto max-w-7xl px-4 pt-6 pb-12 sm:pt-10">
      <AuthenticationWrapper>
        <div className="space-y-4">
          <BillingPanel />
          {/* Calendar switcher and the selected calendar's habits */}
          <MemoizedCalendarContainer
            calendarView={view}
            calendars={memoizedData.calendars}
            completions={memoizedData.completions}
            days={days}
            habits={memoizedData.habits}
            monthViewData={viewData}
            onViewChange={setView}
            view={view}
            isLoading={isLoading}
          />
          {/* Import/Export is a secondary action */}
          <div className="flex justify-end">
            <ImportExport />
          </div>
        </div>
      </AuthenticationWrapper>
    </div>
  );
}
