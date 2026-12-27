# Deployment: Hetzner + Coolify + self-hosted Convex

The stack is three containers from `docker-compose.yml`:

| Service | Image | Port | Public URL (example) |
| --- | --- | --- | --- |
| `convex-backend` | `ghcr.io/convex/convex-backend` (pinned) | 3210 API, 3211 HTTP actions | `convex-api.example.com`, `convex-site.example.com` |
| `convex-dashboard` | `ghcr.io/convex/convex-dashboard` (pinned, same build) | 6791 | `convex-dashboard.example.com` (optional, admin only) |
| `app` | built from `Dockerfile` (Next.js standalone) | 3000 | `app.example.com` |

No domain is chosen yet. Every URL below is an env value; the examples are placeholders.

## 1. Prerequisites

- Coolify project with a Docker Compose resource pointing at this repo.
- HTTPS domains in Coolify for the four public endpoints: API, site (HTTP actions), app, and optionally the dashboard. Coolify terminates TLS.
- Values (never commit them):
  - `INSTANCE_SECRET`: `openssl rand -hex 32`.
  - Resend API key and a verified sender.
  - Google and GitHub OAuth apps.
  - Polar organization token, webhook secret, product id.

## 2. Environment for Coolify

Set these in Coolify (build-time and runtime variables both; `NEXT_PUBLIC_*` are inlined at build time, so a change needs a rebuild):

```
INSTANCE_NAME=streak-calendar
INSTANCE_SECRET=<hex>
CONVEX_CLOUD_ORIGIN=https://convex-api.example.com
CONVEX_SITE_ORIGIN=https://convex-site.example.com
NEXT_PUBLIC_CONVEX_URL=https://convex-api.example.com
NEXT_PUBLIC_SITE_URL=https://app.example.com
```

`CONVEX_CLOUD_ORIGIN` is the API origin the browser and the CLI reach. `CONVEX_SITE_ORIGIN` serves OAuth callbacks and the Polar webhook. `NEXT_PUBLIC_CONVEX_URL` must equal `CONVEX_CLOUD_ORIGIN`.

Leave `DO_NOT_REQUIRE_SSL` unset in production.

## 3. Start the backend and get the admin key

1. Deploy the compose stack in Coolify. Wait until `convex-backend` is healthy (`/version` responds).
2. Generate the admin key in the backend container:
   ```
   docker compose exec convex-backend ./generate_admin_key.sh
   ```
   Use the last line. Store it in your password manager. It is the root credential for this deployment, so do not put it in Coolify env for the app container or the dashboard build.
3. Optional dashboard: open the dashboard domain and paste the admin key at login.

## 4. Set Convex deployment environment variables

Run from your machine (the repo checkout), with the self-hosted target set explicitly. Make sure `CONVEX_DEPLOYMENT` is empty so `.env.local` cannot point you at the cloud deployment:

```
export CONVEX_SELF_HOSTED_URL=https://convex-api.example.com
export CONVEX_SELF_HOSTED_ADMIN_KEY=<admin key>
export CONVEX_DEPLOYMENT=
npx convex env set SITE_URL https://app.example.com
npx convex env set RESEND_API_KEY <key>
npx convex env set AUTH_EMAIL_FROM "Streak Calendar <login@your-domain>"
npx convex env set AUTH_GOOGLE_CLIENT_ID <id>
npx convex env set AUTH_GOOGLE_CLIENT_SECRET <secret>
npx convex env set AUTH_GITHUB_CLIENT_ID <id>
npx convex env set AUTH_GITHUB_CLIENT_SECRET <secret>
npx convex env set POLAR_ORGANIZATION_TOKEN <token>
npx convex env set POLAR_WEBHOOK_SECRET <secret>
npx convex env set POLAR_PRODUCT_ID <product id>
npx convex env set POLAR_SERVER production   # or sandbox
```

`npx convex env list` shows names only. Do not paste the output into tickets.

Convex Auth 2.x needs no JWT key generation: the auth component derives issuer and JWKS from the backend's own `CONVEX_CLOUD_URL`.

## 5. Deploy the Convex functions

```
npx convex deploy --yes
```

Run with the same self-hosted env as step 4. A successful deploy ends with `Deployed Convex functions to https://convex-api.example.com`.

After any schema or function change, regenerate bindings against this deployment (`npx convex codegen`) and commit `convex/_generated`.

## 6. Provider configuration

- **Google OAuth** (Authorized redirect URI): `https://convex-site.example.com/oauth/google/callback`
- **GitHub OAuth** (Authorization callback URL): `https://convex-site.example.com/oauth/github/callback`
- **Polar webhook**: `https://convex-site.example.com/polar/events`, using the same secret as `POLAR_WEBHOOK_SECRET`.
- **Resend**: verify the sender domain used in `AUTH_EMAIL_FROM`.

## 7. Build and deploy the app

Coolify builds the `app` service from the `Dockerfile`, passing `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_SITE_URL` as build args. Check:

```
curl -I https://app.example.com/sign-in   # expect 200
```

The container healthcheck calls `/sign-in` locally.

## 8. Migrate existing Cloud users

Do this once, in a maintenance window, before pointing users at the new app. The cloud deployment stays untouched and can be used as the rollback target until you decommission it.

1. **Export data from Convex Cloud** (your machine, the cloud deployment credentials in `.env.local`):
   ```
   npx convex export --prod --include-file-storage --path cloud-export.zip
   ```
   Keep the zip out of git.
2. **Export Clerk users** (read-only Backend API call):
   ```
   CLERK_SECRET_KEY=<secret key> node scripts/migration/export-clerk-users.mjs
   ```
   This writes `scripts/migration/out/clerk-users.jsonl` with verified primary emails only. Check the summary line.
3. **Import the data into the self-hosted backend** (this replaces data in the target; use only on a fresh deployment):
   ```
   CONVEX_SELF_HOSTED_URL=https://convex-api.example.com CONVEX_SELF_HOSTED_ADMIN_KEY=<key> CONVEX_DEPLOYMENT= \
     npx convex import --replace-all --yes cloud-export.zip
   ```
4. **Fill the legacy mapping** (idempotent):
   ```
   CONVEX_SELF_HOSTED_URL=https://convex-api.example.com CONVEX_SELF_HOSTED_ADMIN_KEY=<key> \
     node scripts/migration/import-legacy-users.mjs
   ```
5. **Verify**: sign in with a migrated account (Google, GitHub, or email magic link). Its calendars should appear. The claim runs on sign-in and rewrites rows from the Clerk id to the new user id in batches.
6. **Clean up**: delete `scripts/migration/out/` and the export zip.

Migrated users sign in with a method that proves the same email. Accounts whose Clerk email is unverified are not mapped.

## 9. Backups

The database and file storage live in the `convex-data` volume (`/convex/data`).

- Logical backup (preferred, works while running):
  ```
  CONVEX_SELF_HOSTED_URL=https://convex-api.example.com CONVEX_SELF_HOSTED_ADMIN_KEY=<key> CONVEX_DEPLOYMENT= \
    npx convex export --include-file-storage --path backup-$(date +%F).zip
  ```
- Volume backup (stop the backend first): `docker run --rm -v streak-calendar_convex-data:/data -v "$PWD":/backup alpine tar czf /backup/convex-data-$(date +%F).tgz -C /data .`

Store backups off the server. Test a restore on a scratch deployment before relying on it.

## 10. Local smoke test

One command runs the whole stack on your machine with no external accounts (Docker Desktop required):

```
pnpm dev:local
```

It checks Docker, starts the Convex backend in Docker (`docker-compose.yml`, `convex-backend` only), generates `.env.dev-local` once (gitignored, holds a random `INSTANCE_SECRET` and the admin key), sets any missing Convex env vars to placeholders, deploys `convex/` to the local backend, and runs `next dev` on the first free port from 3000. It prints the URL. Nothing is sent to the cloud: the script ignores `.env.local` and `.env` for Convex targeting, and every backend URL is `127.0.0.1`.

Sign-in: open the printed URL's `/sign-in`, request a link, then run

```
pnpm dev:local:link
```

It prints the latest sign-in link from the local backend. Open it in the same browser tab you requested it from. Emails are not delivered: `RESEND_API_KEY` is a placeholder, so the send fails at Resend and the body stays in the local backend only. Google, GitHub and Polar sign-in and billing do not work locally.

`pnpm dev:local:down` stops the Docker stack and keeps data in the `convex-data` volume. Ctrl+C stops `next dev`. Running `pnpm dev:local` again reuses the data; `SITE_URL` is updated to the port it binds. To wipe local data, run `docker compose --env-file .env.dev-local down -v` and delete `.env.dev-local`.

## Remaining owner decisions

- Choose domains and TLS in Coolify.
- Decide whether the dashboard is exposed (it grants full data access with the admin key) or kept on a private network.
- Pick `POLAR_SERVER` (sandbox or production).
