"use client";

import { useRouter } from "@/i18n/routing";
import { MAGIC_LINK_REDIRECT_KEY, safeRedirectPath } from "@/lib/safe-redirect";
import { api } from "@server/convex/_generated/api";
import { useSignInWithEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

interface MagicLinkExchangeProps {
  /** The `code` query parameter from the emailed link. */
  emailCode: string;
}

/**
 * Completes an emailed sign-in link, then returns the user to the page they
 * were on when they asked for the link.
 */
export function MagicLinkExchange({ emailCode }: MagicLinkExchangeProps) {
  const t = useTranslations("auth");
  const router = useRouter();
  const state = useSignInWithEmailMagicLink(api.auth, { emailCode });

  useEffect(() => {
    if (state.status !== "complete") return;
    const redirectTo = window.localStorage.getItem(MAGIC_LINK_REDIRECT_KEY);
    window.localStorage.removeItem(MAGIC_LINK_REDIRECT_KEY);
    router.replace(safeRedirectPath(redirectTo));
  }, [state.status, router]);

  const card = "mx-4 my-16 max-w-sm rounded-lg bg-card p-8 text-center shadow-edge sm:mx-auto";

  if (state.status === "error") {
    const sameBrowser = state.userError.error === "MISSING_SECRET";
    return (
      <div className={card}>
        <p role="alert" className="text-sm text-destructive">
          {sameBrowser ? t("linkSameBrowser") : t("linkInvalid")}
        </p>
      </div>
    );
  }

  return (
    <div className={card}>
      <p className="text-sm text-muted-foreground">{t("signingIn")}</p>
    </div>
  );
}
