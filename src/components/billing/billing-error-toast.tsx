"use client";

import { toast } from "@/hooks/use-toast";
import { ConvexError } from "convex/values";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useCallback } from "react";

/** Returns a handler that shows a readable toast with an upgrade link for billing errors. */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- I/O boundary: caught errors are untyped; decoded below
export function useBillingErrorToast(): (error: unknown) => boolean {
  const t = useTranslations("billing");
  return useCallback(
    // oxlint-disable-next-line anti-slop/no-unknown-parameters -- I/O boundary: caught errors are untyped; decoded below
    (error: unknown): boolean => {
      if (!(error instanceof ConvexError)) return false;
      const data: unknown = error.data;
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- decoding an untyped ConvexError payload at its I/O boundary
      if (typeof data !== "object" || data === null || !("code" in data)) return false;
      let message: string | null = null;
      if (data.code === "CALENDAR_LOCKED") message = t("lockedToast");
      if (data.code === "CALENDAR_LIMIT_REACHED") message = t("limitReachedToast");
      if (message === null) return false;
      toast({
        variant: "destructive",
        description: (
          <>
            {message} <Link href="/pricing" className="underline">{t("upgradeLink")}</Link>
          </>
        ),
      });
      return true;
    },
    [t]
  );
}
