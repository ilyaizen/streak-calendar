/**
 * Trusted JWT issuer for Convex auth.
 *
 * The issuer is environment-driven so each deployment (dev / prod) trusts only
 * its own Clerk instance. Previously two domains were hard-coded here, which
 * meant production accepted tokens minted by the public dev instance, and kept
 * trusting a domain the project no longer controls.
 *
 * Set CLERK_JWT_ISSUER_DOMAIN per deployment in the Convex dashboard.
 */
const issuerDomain = process.env.CLERK_JWT_ISSUER_DOMAIN;

if (!issuerDomain) {
  throw new Error(
    "CLERK_JWT_ISSUER_DOMAIN is not set. Set it on this Convex deployment (Settings → Environment Variables) to the Clerk Frontend API URL, e.g. https://clerk.example.com"
  );
}

const config = {
  providers: [
    {
      domain: issuerDomain,
      applicationID: "convex",
    },
  ],
};

export default config;
