import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { setupGithub } from "@convex-dev/auth/methods/github/server";
import { setupEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/server";

import { components, internal } from "./_generated/api";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`${name} is not set on this Convex deployment`);
  }
  return value;
}

const siteUrl = requireEnv("SITE_URL");

const auth = setupConvexAuth({ component: components.auth });

export const { signOut, refreshSession, isAuthenticated } = auth;

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(
  auth,
  {
    component: components.authGoogle,
    allowedRedirectOrigins: [siteUrl],
  },
).attachUserCallbacks({
  createUser: internal.users.createUserGoogle,
  onSignIn: internal.legacy.claimOnGoogleSignIn,
});

export const { startSignInWithGithub, completeSignInWithGithub } = setupGithub(
  auth,
  {
    component: components.authGithub,
    allowedRedirectOrigins: [siteUrl],
  },
).attachUserCallbacks({
  createUser: internal.users.createUserGithub,
  onSignIn: internal.legacy.claimOnGithubSignIn,
});

export const { sendEmailMagicLink, signInWithEmailMagicLink } =
  setupEmailMagicLink(auth, {
    component: components.authEmail,
    emailSender: {
      kind: "resend",
      sendEmail: components.resend.lib.sendEmail,
      apiKey: requireEnv("RESEND_API_KEY"),
      from: requireEnv("AUTH_EMAIL_FROM"),
    },
    url: `${siteUrl}/sign-in-with-link`,
  }).attachUserCallbacks({
    createUser: internal.users.createUserEmailMagicLink,
    onSignIn: internal.legacy.claimOnEmailMagicLinkSignIn,
  });
