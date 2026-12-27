import { getTranslations } from "next-intl/server";

/**
 * Route-level loading UI. Shown while a segment's server work is in flight.
 */
export default async function Loading() {
  const t = await getTranslations("status");
  return (
    <div
      className="container mx-auto flex max-w-7xl items-center justify-center pt-32"
      role="status"
      aria-live="polite"
    >
      <div
        className="size-6 animate-spin rounded-full border-2 border-rule-strong border-t-coral motion-reduce:animate-none"
        aria-hidden="true"
      />
      <span className="sr-only">{t("loading")}</span>
    </div>
  );
}
