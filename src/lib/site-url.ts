/**
 * Canonical origin for metadata (`metadataBase`, Open Graph URLs).
 *
 * Environment-driven so the site can move between a Vercel subdomain and a real
 * domain without a code change. The previous hard-coded www.streakcalendar.com
 * pointed at an expired domain.
 *
 * - `NEXT_PUBLIC_SITE_URL` — set this once a custom domain is attached.
 * - `VERCEL_URL` — the per-deployment hostname, so previews describe themselves.
 * - localhost — development fallback.
 */
export function getSiteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(explicit);

  const vercel = process.env.VERCEL_URL;
  if (vercel) return new URL(`https://${vercel}`);

  return new URL("http://localhost:3000");
}
