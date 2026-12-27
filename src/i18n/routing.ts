import { createNavigation } from "next-intl/navigation";
import { defineRouting } from "next-intl/routing";

/**
 * Single source of truth for locale configuration.
 *
 * Collapsed to `en` while the UI is rewritten; the `[locale]` segment stays so
 * the other locales can return without moving every route. `as-needed` keeps
 * canonical URLs unprefixed (`/calendar`) while next-intl still redirects the
 * old prefixed form (`/en/calendar`), so existing bookmarks survive.
 */
export const routing = defineRouting({
  locales: ["en"],
  defaultLocale: "en",
  localePrefix: "as-needed",
});

export const { locales, defaultLocale } = routing;

export type Locale = (typeof routing.locales)[number];

export const { Link, redirect, usePathname, useRouter } = createNavigation(routing);
