"use client";

import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

/**
 * Route-level error boundary. Catches render and data errors inside the locale
 * segment and offers a retry without a full reload.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errorPage");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 pt-32 text-center">
      <div className="flex w-full flex-col items-center gap-4 rounded-lg bg-card p-8 shadow-edge">
        <h1 className="text-xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
        {error.digest && (
          <p className="font-mono text-xs text-muted-foreground">
            {t("reference", { digest: error.digest })}
          </p>
        )}
        <Button onClick={reset}>{t("retry")}</Button>
      </div>
    </div>
  );
}
