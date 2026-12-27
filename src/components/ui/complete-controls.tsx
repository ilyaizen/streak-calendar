"use client";

/* oxlint-disable anti-slop/no-shape-in-symbol-names -- canvas-confetti API names (shapeFromPath, shapes option) */

import { useCalendarLocked } from "@/components/calendar/calendar-lock";
import { Button } from "@/components/ui/button";
import { CompleteTimer } from "@/components/ui/complete-timer";
import { ConfettiButton } from "@/components/ui/confetti";
import { useBrand } from "@/lib/use-brand";
import { brandMarkPath } from "@/components/ui/brand-mark";
import NumberFlow from "@number-flow/react";
import confettiLib from "canvas-confetti";
import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";

import { Id } from "@server/convex/_generated/dataModel";

/**
 * A versatile control component that handles completion tracking with optional timer functionality.
 * Supports increment/decrement operations and displays confetti animations on completion.
 */

interface CompleteControlsProps {
  /** Current count value */
  count: number;
  /** Callback to increment the count */
  onIncrement: () => Promise<void>;
  /** Callback to decrement the count */
  onDecrement: () => Promise<void>;
  /** Visual style variant for the buttons */
  variant?: "default" | "ghost";
  /** Timer duration in minutes (optional) */
  timerDuration?: number;
  /** Callback triggered on completion (increment/decrement/timer finish) */
  onComplete?: () => void;
  /** Name of the habit */
  habitName?: string;
  /** Whether the controls are disabled */
  disabled?: boolean;
  /** Habit ID */
  habitId: Id<"habits">;
}

export function CompleteControls({
  count,
  onIncrement,
  onDecrement,
  variant = "default",
  timerDuration,
  onComplete,
  disabled: disabledProp = false,
  habitId,
}: CompleteControlsProps) {
  const locked = useCalendarLocked();
  const disabled = disabledProp || locked;
  const t = useTranslations("calendar.controls");
  const brand = useBrand();
  const confettiShape = useMemo(() => confettiLib.shapeFromPath(brandMarkPath(brand)), [brand]);

  const handleIncrement = useCallback(async () => {
    await onIncrement();
    onComplete?.();
  }, [onIncrement, onComplete]);

  const handleDecrement = useCallback(async () => {
    await onDecrement();
    onComplete?.();
  }, [onDecrement, onComplete]);

  const getConfettiOptions = useCallback(
    (origin?: { x: number; y: number }) => ({
      angle: 90 + (Math.random() - 0.5) * 90,
      particleCount: 17,
      spread: 45 + Math.random() * 75,
      startVelocity: 35,
      gravity: 0.7,
      decay: 0.9,
      ticks: 200,
      colors: ["#FF0000", "#FFA500", "#FFFF00", "#00FF00", "#00FFFF", "#0000FF", "#FF00FF"],
      shapes: [confettiShape],
      scalar: 1.5,
      origin: origin || { x: 0.5, y: 1 },
      disableForReducedMotion: false,
    }),
    [confettiShape]
  );

  if (!habitId) {
    console.error("CompleteControls requires habitId");
    return null;
  }

  // Timer mode with count = 0: Show start button
  if (timerDuration) {
    if (count === 0) {
      return (
        <div className="flex w-[96px] flex-col gap-px">
          <CompleteTimer
            count={count}
            timerDuration={timerDuration}
            onComplete={handleIncrement}
            disabled={disabled}
            habitId={habitId}
            variant={variant}
          />
        </div>
      );
    }

    // Timer mode with count > 0: Show decrement and timer controls
    return (
      <div className="flex w-[96px] flex-col gap-px">
        <div className="flex w-[96px] items-center justify-between gap-1">
          <Button
            variant={variant}
            size="icon"
            className="aspect-square h-6 w-6 rounded-full p-0"
            onClick={handleDecrement}
            disabled={disabled}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <div className="flex-1 text-center font-medium">
            <NumberFlow value={count} format={{ style: "decimal" }} />
          </div>
          <CompleteTimer
            count={count}
            timerDuration={timerDuration}
            onComplete={handleIncrement}
            disabled={disabled}
            habitId={habitId}
            variant={variant}
          />
        </div>
      </div>
    );
  }

  // Non-timer mode with count = 0: Show complete button
  if (count === 0) {
    return (
      <div className="flex w-[96px] flex-col gap-px">
        <ConfettiButton
          variant={variant}
          size="sm"
          className="h-6 w-[96px] text-xs"
          onClick={handleIncrement}
          options={getConfettiOptions()}
          disabled={disabled}
        >
          {t("complete")}
        </ConfettiButton>
      </div>
    );
  }

  // Non-timer mode with count > 0: Show increment/decrement controls
  return (
    <div className="flex w-[96px] flex-col gap-px">
      <div className="flex w-[96px] items-center justify-between">
        <Button
          variant={variant}
          size="icon"
          className="aspect-square h-6 w-6 rounded-full p-0"
          onClick={handleDecrement}
          disabled={disabled}
        >
          <Minus className="h-4 w-4" />
        </Button>
        <span className="w-[72px] text-center font-medium">
          <NumberFlow value={count} format={{ style: "decimal" }} />
        </span>
        <ConfettiButton
          variant={variant}
          size="icon"
          className="aspect-square h-6 w-6 rounded-full p-0"
          onClick={handleIncrement}
          options={getConfettiOptions()}
          disabled={disabled}
        >
          <Plus className="h-4 w-4" />
        </ConfettiButton>
      </div>
    </div>
  );
}
