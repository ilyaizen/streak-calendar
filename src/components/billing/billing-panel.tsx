"use client";

import { Button } from "@/components/ui/button";
import { api } from "@server/convex/_generated/api";
import { useAction, useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";

/** Plan status plus the upgrade (free) or manage (paid) entry point. */
export function BillingPanel() {
  const t = useTranslations("billing");
  const status = useQuery(api.billing.status);
  const createCheckout = useAction(api.billing.createCheckout);
  const createCustomerPortal = useAction(api.billing.createCustomerPortal);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Read once on mount: return from Polar checkout. The plan may lag the
  // payment until the webhook lands, so the banner stays until the plan flips.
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

  return (
    <div className="mx-4 my-4 flex flex-col gap-2 rounded-lg border bg-card p-4 text-sm shadow-edge">
      {justCheckedOut && (
        <p>{status.plan === "paid" ? t("checkoutSuccess") : t("checkoutPending")}</p>
      )}
      <p>{t("summary", { count: status.count, limit: status.limit })}</p>
      {status.lockedCalendarIds.length > 0 && (
        <p>{t("locked", { count: status.lockedCalendarIds.length })}</p>
      )}
      {!status.canCreateCalendar && <p>{t("limitReached")}</p>}
      <div className="flex gap-2">
        {status.plan === "free" ? (
          <Button
            size="sm"
            disabled={pending}
            onClick={() => redirectTo(() => createCheckout({}))}
          >
            {t("upgrade")}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => redirectTo(() => createCustomerPortal({}))}
          >
            {t("manage")}
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
