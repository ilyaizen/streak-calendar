import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";

import { locales, routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

// Define protected routes.
// Patterns accept an optional leading locale segment: `localePrefix: "as-needed"`
// serves `/calendar` canonically but still resolves the prefixed `/en/calendar`,
// and both have to be protected.
const localeSegment = `(?:/(?:${locales.join("|")}))?`;
const isProtectedRoute = createRouteMatcher([
  new RegExp(`^${localeSegment}/calendars?(?:/.*)?$`),
  new RegExp(`^${localeSegment}/habits(?:/.*)?$`),
]);

export default clerkMiddleware(async (auth, req: NextRequest) => {
  const { pathname } = req.nextUrl;

  // Skip middleware for static files and Next.js internals
  if (
    pathname.startsWith("/_next") ||
    /\.(png|jpe?g|svg|ico|webp|woff2?|css|js|map)$/i.test(pathname)
  ) {
    return;
  }

  // Protect specific routes
  if (isProtectedRoute(req)) {
    await auth.protect();
  }

  return intlMiddleware(req);
});

export const config = {
  matcher: ["/((?!api|_next).*)"],
};
