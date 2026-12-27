/**
 * Canonical origin for metadata (`metadataBase`, Open Graph URLs).
 *
 * Environment-driven so the site can move between hosts without a code change.
 * The previous hard-coded www.streakcalendar.com pointed at an expired domain.
 *
 * - `NEXT_PUBLIC_SITE_URL` — the public origin of the app.
 * - localhost — development fallback.
 */
export function getSiteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(explicit);

  return new URL("http://localhost:3000");
}
