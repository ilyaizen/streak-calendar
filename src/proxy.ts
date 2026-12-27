import { convexAuthNextjsProxy, nextjsProxyRedirect } from "@/lib/auth-server";
import createMiddleware from "next-intl/middleware";

import { defaultLocale, locales, routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

// Define protected routes.
// Patterns accept an optional leading locale segment: `localePrefix: "as-needed"`
// serves `/calendar` canonically but still resolves the prefixed `/en/calendar`,
// and both have to be protected.
const localePattern = `(?:/(${locales.join("|")}))?`;
const protectedPath = new RegExp(`^${localePattern}/(?:calendars?|habits)(?:/.*)?$`);

export default convexAuthNextjsProxy(async (req, { isAuthenticated }) => {
  const { pathname, search } = req.nextUrl;

  // Skip middleware for static files and Next.js internals
  if (
    pathname.startsWith("/_next") ||
    /\.(png|jpe?g|svg|ico|webp|woff2?|css|js|map)$/i.test(pathname)
  ) {
    return;
  }

  if (protectedPath.test(pathname) && !(await isAuthenticated())) {
    const locale = pathname.match(new RegExp(`^/(${locales.join("|")})(?=/|$)`))?.[1];
    const prefix = locale && locale !== defaultLocale ? `/${locale}` : "";
    const returnTo = encodeURIComponent(`${pathname}${search}`);
    return nextjsProxyRedirect(req, `${prefix}/sign-in?redirectTo=${returnTo}`);
  }

  return intlMiddleware(req);
});

export const config = {
  // `/auth/*` hosts the Convex Auth route handlers and must not get locale routing.
  matcher: ["/((?!api|auth/|_next).*)"],
};
