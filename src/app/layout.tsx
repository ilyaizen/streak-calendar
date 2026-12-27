import { defaultLocale } from "@/i18n/routing";
import { BRAND_ICON_ID, brandInitScript } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { Geist_Mono } from "next/font/google";

import "./globals.css";

/**
 * Root layout component for the Streak Calendar application.
 * This is the top-level layout that wraps all pages and provides common functionality.
 *
 * `<html>` and `<body>` are both rendered here. They used to be split across this
 * file and `[locale]/layout.tsx`, which meant no single component owned the
 * document shell.
 *
 * Fonts: General Sans comes from Fontshare (`font-sans`, no files are vendored);
 * Geist Mono comes from next/font (`font-mono`).
 */

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <head>
        {/* sets data-brand before first paint; must stay first in head */}
        <link id={BRAND_ICON_ID} rel="icon" type="image/svg+xml" href="/brand-x.svg" />
        {/* sets data-brand and the favicon before first paint; must follow the icon link */}
        <script dangerouslySetInnerHTML={{ __html: brandInitScript }} />
        {/* third-party font stylesheet */}
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap"
        />
      </head>
      <body className={cn(geistMono.variable, "min-h-screen bg-background font-sans antialiased")}>
        {children}
      </body>
    </html>
  );
}
