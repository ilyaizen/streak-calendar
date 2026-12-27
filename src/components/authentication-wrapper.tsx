"use client";

import { Authenticated, Unauthenticated } from "@/components/auth-state";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/routing";
import { useTranslations } from "next-intl";

/**
 * Client-side authentication wrapper component using Convex Auth.
 * Conditionally renders content based on user's authentication state.
 * Shows a sign-in prompt for unauthenticated users.
 */

/**
 * Props interface for the AuthenticationWrapper component
 */
interface AuthenticationWrapperProps {
  /** Content to render when user is authenticated */
  children: React.ReactNode;
}

/**
 * Wraps content with authentication checks.
 * Shows protected content for authenticated users and a sign-in prompt for others.
 */
export function AuthenticationWrapper({ children }: AuthenticationWrapperProps) {
  const t = useTranslations("auth");
  const pathname = usePathname();
  return (
    <>
      <Authenticated>{children}</Authenticated>

      <Unauthenticated>
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
          <h2 className="text-xl font-semibold">{t("signInPrompt")}</h2>
          <Button asChild>
            <Link href={{ pathname: "/sign-in", query: { redirectTo: pathname } }}>
              {t("signIn")}
            </Link>
          </Button>
        </div>
      </Unauthenticated>
    </>
  );
}
