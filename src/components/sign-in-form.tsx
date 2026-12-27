"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/routing";
import { MAGIC_LINK_REDIRECT_KEY } from "@/lib/safe-redirect";
import { api } from "@server/convex/_generated/api";
import { useSendEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import { useSignInWithGithub } from "@convex-dev/auth/methods/github/react";
import { useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { useConvexAuth } from "convex/react";
import { useTranslations } from "next-intl";
import { FormEvent, useEffect, useState } from "react";

interface SignInFormProps {
  /** Same-site path to return to after signing in. */
  redirectTo: string;
}

/**
 * Sign-in page body: Google, GitHub, or an email magic link.
 */
export function SignInForm({ redirectTo }: SignInFormProps) {
  const t = useTranslations("auth");
  const router = useRouter();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const google = useSignInWithGoogle(api.auth);
  const github = useSignInWithGithub(api.auth);
  const { sendMagicLink, pending } = useSendEmailMagicLink(api.auth);

  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && isAuthenticated) router.replace(redirectTo);
  }, [isAuthenticated, isLoading, redirectTo, router]);

  async function signInWithProvider(provider: "google" | "github") {
    setError(null);
    const absoluteRedirect = new URL(redirectTo, window.location.origin).toString();
    const result =
      provider === "google"
        ? await google.signIn({ redirectTo: absoluteRedirect })
        : await github.signIn({ redirectTo: absoluteRedirect });
    if (result.status === "error") setError(t("errorGeneric"));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    window.localStorage.setItem(MAGIC_LINK_REDIRECT_KEY, redirectTo);
    const result = await sendMagicLink({ email });
    if (!result.success) {
      setError(t("errorGeneric"));
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="mx-4 my-16 flex flex-col gap-4 rounded-lg bg-card p-8 shadow-edge sm:mx-auto sm:w-full sm:max-w-sm">
        <h1 className="text-2xl font-semibold">{t("checkInboxTitle")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("checkInboxDescription", { email: sentTo })}
        </p>
        <Button variant="outline" onClick={() => setSentTo(null)}>
          {t("tryAgain")}
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-4 my-16 flex flex-col gap-4 rounded-lg bg-card p-8 shadow-edge sm:mx-auto sm:w-full sm:max-w-sm">
      <h1 className="text-2xl font-semibold">{t("signInTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("signInDescription")}</p>

      <Button variant="outline" onClick={() => signInWithProvider("google")}>
        {t("continueWithGoogle")}
      </Button>
      <Button variant="outline" onClick={() => signInWithProvider("github")}>
        {t("continueWithGithub")}
      </Button>

      <p className="text-center text-sm text-muted-foreground">{t("or")}</p>

      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="sign-in-email">{t("emailLabel")}</Label>
          <Input
            id="sign-in-email"
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? t("emailSending") : t("emailSubmit")}
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
