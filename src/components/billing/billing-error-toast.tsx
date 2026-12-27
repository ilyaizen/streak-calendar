"use client";

import { toast } from "@/hooks/use-toast";
import { ConvexError } from "convex/values";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useCallback } from "react";

/** Returns a handler that shows a readable toast with an upgrade link for billing errors. */
export function useBillingErrorToast(): (error: unknown) => boolean {
  const t = useTranslations("billing");
  return useCallback(
    (error: unknown): boolean => {
      if (!(error instanceof ConvexError)) return false;
      const data: unknown = error.data;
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
