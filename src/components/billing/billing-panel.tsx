"use client";

import { Button } from "@/components/ui/button";
import { api } from "@server/convex/_generated/api";
import { useAction, useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";

/**
 * Quiet one-line plan status. The upgrade button appears only when the plan is at
 * its calendar limit or has read-only calendars; paid plans get a manage link.
 */
export function BillingPanel() {
  const t = useTranslations("billing");
  const status = useQuery(api.billing.status);
  const createCheckout = useAction(api.billing.createCheckout);
  const createCustomerPortal = useAction(api.billing.createCustomerPortal);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Read once on mount: return from Polar checkout. The plan may lag the
  // payment until the webhook lands, so the message stays until the plan flips.
  const [justCheckedOut] = useState(
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- SSR guard: detects the environment, does not narrow a value
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("checkout") === "success"
  );

  if (status === undefined) return null;

  async function redirectTo(getUrl: () => Promise<{ url: string }>) {
    setPending(true);
    setError(null);
    try {
      const { url } = await getUrl();
      window.location.assign(url);
    } catch {
      setError(t("error"));
      setPending(false);
    }
  }

  const atLimit = !status.canCreateCalendar || status.lockedCalendarIds.length > 0;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
      <span>{t(status.plan === "paid" ? "planPaid" : "planFree")}</span>
      <span aria-hidden>·</span>
      <span>{t("summary", { count: status.count, limit: status.limit })}</span>
      {status.lockedCalendarIds.length > 0 && (
        <span className="text-foreground">
          {t("locked", { count: status.lockedCalendarIds.length })}
        </span>
      )}
      {!status.canCreateCalendar && <span className="text-foreground">{t("limitReached")}</span>}
      {status.plan === "free" && atLimit && (
        <Button size="sm" disabled={pending} onClick={() => redirectTo(() => createCheckout({}))}>
          {t("upgrade")}
        </Button>
      )}
      {status.plan === "paid" && (
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => redirectTo(() => createCustomerPortal({}))}
        >
          {t("manage")}
        </Button>
      )}
      {justCheckedOut && (
        <span className="basis-full">
          {status.plan === "paid" ? t("checkoutSuccess") : t("checkoutPending")}
        </span>
      )}
      {error && (
        <p role="alert" className="basis-full text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
