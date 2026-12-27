import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Id } from "@server/convex/_generated/dataModel";
import { Lock, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * Pill switcher listing every calendar; exactly one is shown at a time.
 * Each pill carries the calendar's colour dot and a lock for read-only calendars.
 */

/** Tailwind background class for a calendar's stored colour theme */
export function getCalendarColorClass(colorTheme: string): string {
  return colorTheme.startsWith("bg-") ? colorTheme : `bg-${colorTheme}-500`;
}

interface CalendarSwitcherProps {
  calendars: Array<{ _id: Id<"calendars">; name: string; colorTheme: string }>;
  selectedId: Id<"calendars">;
  isLocked: (id: Id<"calendars">) => boolean;
  onSelect: (id: Id<"calendars">) => void;
  onNew: () => void;
}

export function CalendarSwitcher({
  calendars,
  selectedId,
  isLocked,
  onSelect,
  onNew,
}: CalendarSwitcherProps) {
  const t = useTranslations("calendar.container.switcher");

  return (
    <div role="group" aria-label={t("label")} className="flex flex-wrap items-center gap-2">
      {calendars.map((calendar) => {
        const selected = calendar._id === selectedId;
        const locked = isLocked(calendar._id);
        return (
          <button
            key={calendar._id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(calendar._id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring",
              selected
                ? "border-border bg-card text-foreground shadow-edge"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <span
              aria-hidden
              className={cn("h-2.5 w-2.5 shrink-0 rounded-full", getCalendarColorClass(calendar.colorTheme))}
            />
            {calendar.name}
            {locked && (
              <span role="img" aria-label={t("locked")} className="inline-flex">
                <Lock className="h-3.5 w-3.5" />
              </span>
            )}
          </button>
        );
      })}
      <Button
        variant="outline"
        size="sm"
        className="rounded-full"
        aria-label={t("newLabel")}
        onClick={onNew}
      >
        <Plus className="h-4 w-4" />
        {t("new")}
      </Button>
    </div>
  );
}
