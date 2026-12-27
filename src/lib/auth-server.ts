import { api } from "@server/convex/_generated/api";
import { setupConvexAuthServer } from "@convex-dev/auth/ssr";
import { setupConvexAuthNextjs } from "@convex-dev/auth/ssr/nextjs";

/**
 * Server-side Convex Auth wiring for Next.js. Imported only by the proxy, the
 * `/auth/*` route handlers and the server layout; never by client code.
 */

// SAFETY: Next inlines NEXT_PUBLIC_* at build time; the deployment always sets it, so the value is a string.
const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL as string;
const cookieOptions = { secure: process.env.NODE_ENV === "production" };

export const {
  convexAuthNextjsProxy,
  nextjsProxyRedirect,
  ConvexAuthNextjsServerProvider,
} = setupConvexAuthNextjs({
  convexUrl,
  refreshSession: api.auth.refreshSession,
  isAuthenticated: api.auth.isAuthenticated,
  cookieOptions,
});

// The auth proxy only carries sign-in results that mint a session. The
// start and send calls return no session and go straight to Convex.
export const auth = setupConvexAuthServer({
  convexUrl,
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  signIn: [
    api.auth.completeSignInWithGoogle,
    api.auth.completeSignInWithGithub,
    api.auth.signInWithEmailMagicLink,
  ],
  cookieOptions,
});
