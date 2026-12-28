# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Breaking Changes

- Sign-in moved from Clerk to Convex Auth (Google, GitHub, or email link). Existing accounts
  and their data are not carried over; sign up again.
- Billing moved to Polar: four calendars free, then $3/month.
- Vercel builds only Next.js. Deploy Convex and Convex Auth separately on Hetzner.

### Added

- Email-link sign-in alongside Google and GitHub.
- Coral design system (`DESIGN.md`) across the UI.
- Vite+ quality gates and all 15 generic anti-slop lint rules; Next.js still owns dev/build,
  and the TypeScript and Next ESLint checks remain required.
- GitHub Actions CI (`.github/workflows/ci.yml`) running `typecheck` → `lint` → `build` on
  every pull request and on pushes to `main`.
- `typecheck` script (`tsc --noEmit`). Type errors previously surfaced only during
  `next build`.
- `.nvmrc`, `packageManager`, and `engines.node`, so local, CI, and Vercel all resolve the
  same Node (22.23.1) and pnpm (11.15.1).
- `loading.tsx` and `error.tsx` for the locale segment and a global `not-found.tsx`. None
  existed, so `notFound()` in the locale layout fell through to the framework default.

### Fixed

- OAuth sign-in callbacks (`convexAuthCode` / `convexAuthError`) pass through the route
  proxy so the callback page can redeem the ticket or show the error; it was bouncing the
  request to `/sign-in` and dropping the code, so Google and GitHub sign-in never completed.
- Completions are bucketed into the user's calendar day, not UTC. The client records the
  IANA zone (`tz`) with each completion, and timers count on the day they started. Rows
  written before this change have no zone and keep their UTC day, so no displayed day moves.
  Import and export carry `tz` too. The grid and streak/statistics views use the same day
  keys (fixes Known Issues #1; #2 was already resolved by STR-03).
- Header user menu shows the email initial, or a user icon, when a signed-in account has no
  name or photo; it previously rendered an empty circle.

### Changed

- Cap Convex at 512 MiB on Hetzner. Route HTTPS through Traefik without publishing host ports. Keep the dashboard off by default and bind local ports to loopback.
- Upgraded to Next.js 16.5, Tailwind CSS 4, and Convex Auth 2.1.0.
- Removed Clerk and the Convex Cloud deploy step from the app build.
- **Collapsed the UI to English.** next-intl and the `[locale]` segment stay, so the other
  locales can return without moving every route; their message files are removed from the
  working tree and remain in git history.
- `localePrefix` is now `as-needed`, making `/calendar` the canonical URL. `/en/calendar`
  redirects to it, so existing bookmarks keep working.
- `src/i18n/routing.ts` is the single source of truth for locale config; `src/i18n/settings.ts`
  duplicated the locale list and is gone. `src/middleware.ts` consumes `routing` directly.
- `<html>` and `<body>` are both rendered by `src/app/layout.tsx`. They were split across the
  root and locale layouts, so no single component owned the document shell.
- `metadataBase` and the Open Graph URL are env-driven via `NEXT_PUBLIC_SITE_URL` (falling
  back to localhost). They were hard-coded to the expired
  `www.streakcalendar.com`.
- Font preloading is down to Inter and Noto Sans from five families. Noto Hebrew, Arabic and
  SC were preloaded for every visitor and return with their locales.
- README documents pnpm and the `npx convex dev` step, both previously missing or wrong
  (it said `npm install`).

- Committed `pnpm-lock.yaml` and `pnpm-workspace.yaml`; both were git-ignored, so no build
  was reproducible.
- `lint` now runs `eslint .` instead of `next lint` (removed in Next 16).
- Rewrote `eslint.config.mjs`, fixing three bugs that made parts of it inert:
  - the default export was a Promise, not a config array;
  - `eslint-plugin-check-file` was imported as a module namespace instead of its default
    export, so every `check-file/*` rule failed to resolve;
  - the `folder-naming-convention` glob `"src/**/!^[.*"` was malformed and matched nothing.
    It is now `"src/**/"` with `NEXT_JS_APP_ROUTER_CASE`, which permits the App Router's
    dynamic segments.

### Removed

- `src/components/calendar/yearly-overview.tsx` (self-labeled DEPRECATED, import already
  commented out), `src/hooks/use-calendar-state.ts` and `src/hooks/use-debounce.ts` (both
  unreferenced).
- Duplicate mounts: `ThemeProvider` was mounted in both `src/app/providers.tsx` and
  `src/components/root-wrapper.tsx`; `<Toaster />` in both `src/app/[locale]/layout.tsx` and
  `root-wrapper.tsx`. One of each remains.
- `react-hot-toast`. Two toast systems shipped and the Radix one is kept.
- `taurify` devDependency — no Tauri config exists in the repo.
- The footer language switcher, while the app is English-only.

### Fixed

- Calendar and habit toasts now actually appear. They called `react-hot-toast`, whose
  `<Toaster />` was never mounted, so every "Calendar created" / "Habit deleted" message was
  silently dropped.

### Security

- Convex JWT issuer is now environment-driven (`CLERK_JWT_ISSUER_DOMAIN`) instead of two
  hard-coded domains in `convex/auth.config.ts`. The old list trusted
  `clerk.streakcalendar.com` — a domain the project no longer controls, so anyone
  re-registering it could have minted tokens for any user — and also trusted the public
  development instance, meaning production accepted dev-instance tokens. Each deployment
  now trusts only its own instance, and `auth.config.ts` throws at deploy time if the
  variable is unset.
- `migrations.addPositionsToHabits` is now an `internalMutation`. As a public `mutation` it
  was callable by anyone holding `NEXT_PUBLIC_CONVEX_URL` (which ships in the client
  bundle) and rewrote the `position` field on every habit row.
- Fixed `src/middleware.ts` route protection. The matcher used unprefixed paths
  (`/calendar(.*)`) while `localePrefix: "always"` makes every real URL locale-prefixed
  (`/en/calendar`), so `auth.protect()` never fired on any request. Patterns now accept an
  optional locale segment.
- Upgraded `next` `15.1.11` → `^15.5.21`, patching CVE-2025-29927 (middleware authorization
  bypass) and the bulk of the outstanding high-severity advisories. The dependency was
  previously hard-pinned with no range, so it never received patch releases.
- Export no longer writes a plausible-but-empty file when history retrieval fails
  (STR-02). `exportCalendarsAndHabits` returning `null` or `exportCompletions` returning
  nothing now aborts with an error toast naming which fetch failed; previously the hook
  polled with a 100 ms retry loop (up to 80 attempts) and downloaded `{calendars: []}` —
  an empty backup that would destroy the user's habit history on restore.
- Import caps are enforced by partitioning, not rejection (STR-04). Calendars + habits
  import in one transaction and completion history is written chunk by chunk (max 1000
  rows per call, verified against the importing user's identity, dedup preserved), with a
  progress bar and bounded per-chunk retry. Previously a file over 10,000 completions
  was rejected outright, and the old in-transaction loops read a habit's full history
  once per 100-row batch with no per-chunk retry.
- The year (grid) view now fetches the full visible date range (STR-03). It rendered 365
  day cells but only ever queried the 40-day row window, so cells older than 40 days
  looked empty even when the user had history there.

## [2.0.12] - 2025-01-26

Commit Summary: `feat: enhance timer functionality and UI adjustments`

### Changed

- Enhanced timer functionality for improved user experience
  - Updated timer UI to provide clearer countdown display
  - Added visual feedback for timer states (running, stopped, scheduling)
  - Improved accessibility features for better usability

### Fixed

- Resolved issues with timer synchronization between client and server
- Fixed bugs related to timer state management during component unmounting

## [2.0.11] - 2025-01-25

Commit Summary: `refactor: move timer logic to server-side using Convex scheduled functions`

### Changed

- Migrated timer functionality from client to server-side
  - Implemented server-side timer using Convex scheduled functions
  - Added time drift compensation between client and server
  - Improved timer reliability by removing client-side state dependency
  - Timer now persists across page reloads and app closes

### Removed

- Removed client-side timer modal component
- Removed client-side timer state management

## [2.0.10] - 2025-01-21

Commit Summary: `fix: accurate timestamps for habit completions`

### Fixed

- Fixed habit completion timestamps
  - Today's completions now use accurate current timestamp instead of fixed time
  - Past completions maintain midnight timestamp for historical data
  - Improved completion tracking accuracy for current day habits

## [2.0.9] - 2025-01-18

Commit Summary: `fix: implement proper frontend pagination for completions`

### Changed

- Implemented proper frontend pagination for completions
  - Added state management for accumulated completions
  - Added loading states for pagination
  - Fixed type issues with cursor handling
  - Improved performance by loading completions in chunks

## [2.0.8] - 2025-01-18

Commit Summary: `perf: optimize completions query with pagination`

### Changed

- Optimized completions query with cursor-based pagination
  - Added limit and cursor support to prevent loading too many records
  - Capped maximum records per request to 100
  - Improved performance for users with many habit completions

## [2.0.7] - 2025-01-17

Commit Summary: `feat: add Buy Me a Coffee button to About page`

### Added

- Added Buy Me a Coffee button to support project development

## [2.0.6] - 2025-01-16

Commit Summary: `refactor: update next-intl to use stable setRequestLocale`

### Changed

- Updated `next-intl` implementation by replacing deprecated `unstable_setRequestLocale` with stable `setRequestLocale`

### Added

- Added changelog.md to track project changes
- Added instructions.md
