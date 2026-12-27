import { Providers } from "@/app/providers";
import { ThirdPartyScripts } from "@/components/analytics/third-party-scripts";
import { ConvexAuthNextjsServerProvider } from "@/lib/auth-server";
import { RootWrapper } from "@/components/root-wrapper";
import { Toaster } from "@/components/ui/toaster";
import { metadata as i18nMetadata } from "@/i18n/metadata";
import { defaultLocale, locales } from "@/i18n/routing";
import { getSiteUrl } from "@/lib/site-url";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

/**
 * Layout for locale-specific routes.
 * Owns locale validation, message loading and the provider tree. The document
 * shell (`<html>`, `<body>`, fonts) lives in `src/app/layout.tsx`.
 */

/**
 * Pre-render the locale segment at build time.
 */
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Validate requested locale against supported ones
  if (!hasLocale(locales, locale)) {
    notFound();
  }

  // Configure locale for the current request and load translations
  setRequestLocale(locale);
  const messages = await getMessages({ locale });

  return (
    <>
      <ThirdPartyScripts />
      {/* NoScript fallback for users with JavaScript disabled */}
      <noscript>
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background">
          <p className="rounded border bg-card px-6 py-4 text-center shadow-lg">
            Please enable JavaScript to use this app.
          </p>
        </div>
      </noscript>

      {/* Background gradient overlay */}
      <div className="fixed inset-0 bg-gradient-to-t from-muted/60 to-transparent" />

      <ConvexAuthNextjsServerProvider>
        <Providers locale={locale} messages={messages}>
          <main className="relative overflow-x-hidden">
            <RootWrapper>{children}</RootWrapper>
          </main>
          <Toaster />
          <SpeedInsights />
          <Analytics />
        </Providers>
      </ConvexAuthNextjsServerProvider>
    </>
  );
}

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: keyof typeof i18nMetadata }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const meta = i18nMetadata[locale] ?? i18nMetadata.en;
  const siteUrl = getSiteUrl();

  return {
    metadataBase: siteUrl,
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    openGraph: {
      title: meta.title,
      description: meta.description,
      images: ["/og-image.png"],
      type: "website",
      siteName: meta.title.split(" - ")[0],
      // `localePrefix: "as-needed"` means the default locale is served unprefixed
      url: new URL(locale === defaultLocale ? "/" : `/${locale}`, siteUrl).toString(),
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: ["/og-image.png"],
    },
    manifest: "/manifest.json",
  };
}
