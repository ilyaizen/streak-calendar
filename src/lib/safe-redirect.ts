/** localStorage key holding the page to return to after a magic link sign-in. */
export const MAGIC_LINK_REDIRECT_KEY = "auth.redirectTo";

const BASE = "http://x.invalid";

/**
 * Accepts only same-origin paths (`/calendar?x=1#top`). Resolves the input
 * against a dummy base the way a browser would, so tabs, newlines and
 * backslashes cannot smuggle a protocol-relative `//host` through. Anything
 * that changes origin or is not a path falls back to the calendar.
 */
export function safeRedirectPath(path: string | null | undefined): string {
  if (!path || !path.startsWith("/")) return "/calendar";
  let url: URL;
  try {
    url = new URL(path, BASE);
  } catch {
    return "/calendar";
  }
  if (url.origin !== BASE || url.pathname.startsWith("//")) return "/calendar";
  return `${url.pathname}${url.search}${url.hash}`;
}
