# Deployment: Hetzner + Coolify + self-hosted Convex

Use a fresh Convex volume. Do not point the new schema at the old cloud deployment.
The app imports calendar JSON, not Convex backup ZIPs.

## 1. Configure Coolify

Use `docker-compose.yml` alone. Leave the `dashboard` profile disabled and do not generate
extra domains. Coolify terminates TLS and routes to these container ports on its proxy network.
Do not publish host ports or load `docker-compose.local.yml` on the server.

| Host | Service | Port |
| --- | --- | --- |
| `streaks.learntube.online` | `app` | 3000 |
| `streaks-api.learntube.online` | `convex-backend` | 3210 |
| `streaks-site.learntube.online` | `convex-backend` | 3211 |

Check host capacity before building. Confirm DNS points to the intended host before enabling TLS.
Keep the app private during sandbox testing. Providers need access to the callback and webhook routes.

## 2. Set service variables

Generate `INSTANCE_SECRET` once with `openssl rand -hex 32`. Keep it in a password manager.
Supply it only to the backend at runtime. Never pass it to the app build. Leave
`DO_NOT_REQUIRE_SSL` unset. Set these non-secret variables:

```dotenv
INSTANCE_NAME=streak-calendar
CONVEX_CLOUD_ORIGIN=https://streaks-api.learntube.online
CONVEX_SITE_ORIGIN=https://streaks-site.learntube.online
NEXT_PUBLIC_CONVEX_URL=https://streaks-api.learntube.online
NEXT_PUBLIC_SITE_URL=https://streaks.learntube.online
```

The two `NEXT_PUBLIC_*` values are build arguments and app runtime variables. Rebuild the app
if either changes. `NEXT_PUBLIC_CONVEX_URL` must match `CONVEX_CLOUD_ORIGIN`.

## 3. Start the backend

Deploy the stack. Confirm `https://streaks-api.learntube.online/version` responds over HTTPS.
Run `./generate_admin_key.sh` inside `convex-backend` in a private terminal. Store the last
line in a password manager. Never put the admin key in the app, an image, or a ticket.

## 4. Set the Convex environment

In a fresh Bash session at the repository root, select the new backend explicitly.
Do not use a directory with cloud credentials in `.env` or `.env.local`.

```bash
export CONVEX_SELF_HOSTED_URL=https://streaks-api.learntube.online
export CONVEX_DEPLOYMENT= CONVEX_DEPLOY_KEY=
read -rsp 'Self-hosted admin key: ' CONVEX_SELF_HOSTED_ADMIN_KEY
export CONVEX_SELF_HOSTED_ADMIN_KEY
pnpm exec convex data
```

Stop if the backend is not the intended fresh instance. Use the provider settings in section 6.
Put the following variables in a private dotenv file **outside the checkout**. Replace the
placeholders with real values. Keep all Polar values in the same environment.

```dotenv
SITE_URL=https://streaks.learntube.online
RESEND_API_KEY=<sending key>
AUTH_EMAIL_FROM="Streak Calendar <login@your-verified-domain>"
AUTH_GOOGLE_CLIENT_ID=<client id>
AUTH_GOOGLE_CLIENT_SECRET=<client secret>
AUTH_GITHUB_CLIENT_ID=<client id>
AUTH_GITHUB_CLIENT_SECRET=<client secret>
POLAR_ORGANIZATION_TOKEN=<sandbox token>
POLAR_WEBHOOK_SECRET=<sandbox webhook secret>
POLAR_PRODUCT_ID=<sandbox product id>
POLAR_SERVER=sandbox
```

```bash
pnpm exec convex env set --from-file /private/path/streak.env
pnpm exec convex env list --names-only
```

Remove the temporary file after provisioning. Convex Auth 2.x derives its issuer and JWKS
from the deployment. Do not generate separate JWT keys.

## 5. Deploy functions and regenerate bindings

Use the same session. Confirm the CLI reports the expected self-hosted URL.

```bash
pnpm exec convex deploy --yes
pnpm exec convex codegen
git diff -- convex/_generated
```

Review any generated changes on the feature branch. Close the session when finished.

## 6. Configure providers

- Google authorized redirect URI: `https://streaks-site.learntube.online/oauth/google/callback`
- GitHub authorization callback URL: `https://streaks-site.learntube.online/oauth/github/callback`
- Polar webhook: `https://streaks-site.learntube.online/polar/events`. Match the endpoint secret to `POLAR_WEBHOOK_SECRET`. Create the $3 monthly product in sandbox first.
- Resend: verify the domain in `AUTH_EMAIL_FROM`.

## 7. Check the release

Check `/sign-in` over HTTPS and confirm the browser connects to `wss://streaks-api.learntube.online`.
Test Google, GitHub, and email links separately. Confirm the account menu shows the verified
email after a reload. Start a timed habit, reload, and check that it finishes once.
Complete a Polar sandbox purchase and cancellation. Check the plan and calendar access after each webhook.
Do not enable real payments until these checks pass. Switch the token, product ID, webhook secret,
and `POLAR_SERVER` to production together. Keep sandbox subscriptions out of the live database.

## 8. Back up the self-hosted deployment

With the target from section 4 selected, export outside the repository:

```bash
pnpm exec convex export --include-file-storage --path "$HOME/streak-$(date +%F-%H%M%S).zip"
```

Keep backups off the server. Test a restore on a scratch deployment. For a filesystem backup,
stop the backend first and identify the actual volume mounted at `/convex/data` in Coolify.

## 9. Local smoke test

One command runs the whole stack on your machine with no external accounts (Docker Desktop required):

```
pnpm dev:local
```

It checks Docker, starts the Convex backend in Docker (`docker-compose.yml` with `docker-compose.local.yml`, `convex-backend` only), generates `.env.dev-local` once (gitignored, holds a random `INSTANCE_SECRET` and the admin key), sets any missing Convex env vars to placeholders, deploys `convex/` to the local backend, and runs `next dev` on the first free port from 3000. It prints the URL. Nothing is sent to the cloud: the script ignores `.env.local` and `.env` for Convex targeting, and every backend URL is `127.0.0.1`.

Sign-in: open the printed URL's `/sign-in`, request a link, then run

```
pnpm dev:local:link
```

It prints the latest sign-in link from the local backend. Open it in the same browser tab you requested it from. Emails are not delivered: `RESEND_API_KEY` is a placeholder, so the send fails at Resend and the body stays in the local backend only. Google, GitHub and Polar sign-in and billing do not work locally.

`pnpm dev:local:down` stops the Docker stack and keeps data in the `convex-data` volume. Ctrl+C stops `next dev`. Running `pnpm dev:local` again reuses the data; `SITE_URL` is updated to the port it binds. To wipe local data, run `docker compose --env-file .env.dev-local down -v` and delete `.env.dev-local`.

The local Compose override binds ports to loopback. To run the optional dashboard locally, use
`docker compose -f docker-compose.yml -f docker-compose.local.yml --env-file .env.dev-local --profile dashboard up -d convex-dashboard`.
Stop it with the same command ending in `stop convex-dashboard` instead of `up -d convex-dashboard`.
