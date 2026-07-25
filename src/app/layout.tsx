import { defaultLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { Inter, Noto_Sans } from "next/font/google";

import "./globals.css";

/**
 * Root layout component for the Streak Calendar application.
 * This is the top-level layout that wraps all pages and provides common functionality.
 *
 * `<html>` and `<body>` are both rendered here. They used to be split across this
 * file and `[locale]/layout.tsx`, which meant no single component owned the
 * document shell.
 */

// Latin-only while the app ships English-only. Noto Sans Hebrew/Arabic/SC were
// preloaded for every visitor; they come back with their locales.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const noto = Noto_Sans({
  variable: "--font-noto",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: true,
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <body
        className={cn(
          inter.variable,
          noto.variable,
          "min-h-screen bg-background font-sans antialiased",
          "grid-background"
        )}
      >
        {children}
      </body>
    </html>
  );
}
