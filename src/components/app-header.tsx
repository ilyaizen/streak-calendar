"use client";

import { Link } from "@/i18n/routing";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Authenticated, Unauthenticated } from "./auth-state";
import { BrandToggle } from "./brand-toggle";
import { BrandMark } from "./ui/brand-mark";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";
import { Button } from "./ui/button";

/**
 * AppHeader Component
 *
 * A responsive navigation header component that includes:
 * - Logo and brand name
 * - Navigation links (desktop)
 * - Mobile menu toggle
 * - Theme toggle
 * - Authentication-based actions (Sign in/User button)
 */

export function AppHeader() {
  const t = useTranslations("nav");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="bg-background">
      <div className="container mx-auto px-3 md:px-4">
        <div className="relative flex h-14 items-center justify-between md:h-16">
          {/* Logo */}
          <div className="flex shrink-0 items-center">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-base font-bold md:gap-2 md:text-xl"
            >
              <BrandMark className="h-5 w-5 shrink-0 fill-coral md:h-6 md:w-6" />
              <span className="whitespace-nowrap text-foreground">{t("app.name")}</span>
            </Link>
          </div>

          {/* Desktop navigation */}
          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-6 md:flex">
            <Link
              href="/about"
              className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {t("about")}
            </Link>
            <Link
              href="/calendar"
              className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {t("calendar")}
            </Link>
            <Link
              href="/pricing"
              className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {t("pricing")}
            </Link>
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-1 md:gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9 w-9 md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span className="sr-only">Toggle menu</span>
            </Button>
            <ThemeToggle />
            <BrandToggle />
            <Unauthenticated>
              <Button asChild size="sm" className="h-8 text-xs md:h-9 md:text-sm">
                <Link href="/pricing">{t("getStarted")}</Link>
              </Button>
            </Unauthenticated>
            {/* TODO: 2025-01-05 - what is this? */}
            <div className="flex scale-100 md:mx-2 md:scale-110">
              <Authenticated>
                <UserMenu />
              </Authenticated>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="bg-background md:hidden">
            <div className="flex flex-col space-y-4">
              <Link
                href="/about"
                className="block py-1 font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t("about")}
              </Link>
              <Link
                href="/calendar"
                className="block py-1 font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t("calendar")}
              </Link>
              <Link
                href="/pricing"
                className="block py-1 pb-4 font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {t("pricing")}
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
