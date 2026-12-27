"use client";

import { IntlProvider } from "@/components/intl-provider";
import { Locale, Messages } from "next-intl";
import { ThemeProvider } from "next-themes";
import { PropsWithChildren } from "react";

/**
 * Root providers component that wraps the application with the client-side context providers:
 * - Internationalization (next-intl)
 * - Theme Management (next-themes)
 *
 * Authentication and the Convex client come from `ConvexAuthNextjsServerProvider`,
 * which the locale layout renders around this component.
 */

interface ProvidersProps extends PropsWithChildren {
  locale: Locale; // Current language/locale code
  messages: Messages; // Translation messages for the current locale
}

export function Providers({ children, locale, messages }: ProvidersProps) {
  return (
    <IntlProvider locale={locale} messages={messages}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        {children}
      </ThemeProvider>
    </IntlProvider>
  );
}
