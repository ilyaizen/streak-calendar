# Streak Calendar — Revival Plan

> Status: approved 2026-07-25. Living document — update as phases land.
>
> **Status update:** Done on `chore/upgrade-latest`: Next 16.5, Tailwind 4, Convex Auth (replaces Clerk), Polar billing, Coral UI, Vercel removed, CI test step. Superseded: the Clerk-based PR #4 plan, the Vercel domain decision, and the `src/middleware.ts` route-protection plan. Sections below are the original plan.

## Context

`streak-calendar` has been dormant ~18 months: 481 commits between 2024-12-15 and 2025-01-27, then silence apart from 5 patch commits (one CVE fix in Jan 2026, four audit commits on 2026-07-21). The domain `streakcalendar.com` has expired. A handful of real users and their data still exist in the Convex production deployment, and both Convex and Clerk dashboards are still accessible.

The goal is to bring it back to a current, secure, maintainable foundation and give it a new visual identity — while preserving the existing users' data.

Three problems make this urgent rather than cosmetic:

1. **`next` is hard-pinned at `15.1.11`** (no caret), so it never floated off a version carrying **CVE-2025-29927**, a middleware authorization bypass. `pnpm audit` reports 34 vulnerabilities (1 critical, 13 high), nearly all from `next`.
2. **`convex/auth.config.ts` trusts an expired domain.** It hard-codes `clerk.streakcalendar.com` as a trusted JWT issuer. Because every Convex function scopes data by `identity.subject`, whoever registers that domain could mint tokens for any user. It also trusts the public dev instance `grand-jay-22.clerk.accounts.dev`, meaning production currently accepts dev-instance tokens.
3. **`convex/migrations.ts:8`** exposes `addPositionsToHabits` as a **public unauthenticated mutation** that patches every habit row in the database. `NEXT_PUBLIC_CONVEX_URL` ships in the client bundle.

Separately, route protection has never actually worked: `src/middleware.ts:14` matches `/calendar(.*)` while `localePrefix: "always"` makes real URLs `/en/calendar`, so `auth.protect()` never fires. Real protection comes only from Convex-side `getUserIdentity()`, which — apart from `migrations.ts` — is correctly applied across all 17 other functions.

### Decisions taken

| Decision         | Choice                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| Scope            | Modernize **and** redesign the UI                                                               |
| Design direction | Dense productivity tool (Linear/Height style) — compact rows, keyboard-first, ⌘K, tight density |
| Safety net       | CI gate first (typecheck + lint + build), then upgrade. No unit/e2e tests.                      |
| Backend          | Keep Convex + Clerk                                                                             |
| i18n             | English only for now; locales return once the UI settles                                        |
| Domain           | Vercel subdomain for now — **accepting the Clerk instance switch and full userId remap**        |

### Accepted risk on the domain decision

Clerk production instances require a domain you control (DNS CNAME for `clerk.<domain>`), which `*.vercel.app` cannot provide. Shipping on a Vercel subdomain therefore means running on the Clerk **development** instance. Consequences accepted:

- Clerk user IDs are instance-scoped, so **every existing `userId` changes** → PR #4 carries a real data migration.
- Dev instances show a development badge on Clerk UI components and cap users (~100).
- Dev instances allow open signup.

Mitigation baked into the plan: the issuer and site URL become **environment-driven**, so attaching a real domain later is a dashboard edit plus an env var, not a code change.

---

## Phase 0 — Recon and backup (no code; do before anything else)

**The Clerk user export is irreplaceable.** `userId` in every Convex table is an opaque Clerk ID. If the production instance lapses before it is exported, the data can never be re-associated with a human.

1. Export production Clerk users (`id`, primary email, `createdAt`) via the Clerk Backend API → store offsite.
2. `npx convex export --prod` → store the zip offsite.
3. Confirm the Vercel project link (`.vercel/project.json` exists) and that production env vars are still set.
4. Record the current production `NEXT_PUBLIC_CONVEX_URL` and deployment name.

---

## PR #1 — Security hotfix

Ships before CI exists; small enough to review by eye. Branch `fix/security-hotfix`.

- **`convex/auth.config.ts`** — replace both hard-coded domains with a single `process.env.CLERK_JWT_ISSUER_DOMAIN`, set per-deployment in the Convex dashboard. Removes the expired-domain trust and the prod-trusts-dev-instance hole.
- **`convex/migrations.ts`** — delete. First run a read-only dashboard query for habits with `position == undefined`; if any exist, convert to `internalMutation`, run once, then delete.
- **`src/middleware.ts:14`** — fix `createRouteMatcher` to cover both locale-prefixed and unprefixed forms so `auth.protect()` actually fires.
- **`next` `15.1.11` → `15.5.x`** only. Patches CVE-2025-29927 and the bulk of the highs. `next lint` still exists at 15.5, so no other tooling moves.

Rollback: Vercel promote-previous; Convex redeploy from the prior git ref.

---

## PR #2 — CI gate and reproducibility

Zero behavior change. Branch `chore/ci-and-lockfile`.

- Remove `pnpm-lock.yaml` and `pnpm-workspace.yaml` from `.gitignore`; **commit both**. There is currently no committed lockfile — builds are not reproducible.
- Add `packageManager: "pnpm@11.15.1"`, `engines.node: ">=22.11"`, and `.nvmrc`. Without these, Vercel picks its own Node.
- **Rewrite `eslint.config.mjs`** — three real bugs, independent of version:
  - `export default createConfig()` exports a **Promise**.
  - `await import("eslint-plugin-check-file")` passes the module namespace instead of `.default`.
  - the glob `"src/**/!^[.*"` is malformed, so `folder-naming-convention` is silently a no-op.

  Stay on ESLint 9 here.

- Scripts: `lint: "eslint ."` (replacing `next lint`, removed in Next 16), add `typecheck: "tsc --noEmit"`.
- `.github/workflows/ci.yml` — on PR and push to `main`: `pnpm install --frozen-lockfile` → `typecheck` → `lint` → `next build`. The build needs placeholder `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` in the workflow `env:` block.
- Enable branch protection on `main` requiring the check.

**Expected friction:** fixing the plugin import and the glob turns on rules that have never run. Expect a wall of `check-file` and `next/typescript` errors. Budget a one-time autofix commit inside this PR; downgrade noisy rules to `warn` rather than leaving the gate red.

---

## PR #3 — Dead code, duplicate mounts, collapse to English

Do this **before** any upgrade so codemods never touch code about to be deleted. Branch `refactor/cleanup-and-en-only`.

**Delete:**

- `src/components/calendar/yearly-overview.tsx` (231 lines, self-labeled DEPRECATED; import already commented out)
- `src/hooks/use-calendar-state.ts`, `src/hooks/use-debounce.ts` (both unreferenced — grep to confirm)
- the commented JSX and the now-pointless `useDateRange(365)` in `src/app/[locale]/calendar/page.tsx` (lines 6–7, 21, 35, 56–63)
- `taurify` devDependency (no Tauri config present)

**De-duplicate:**

- `ThemeProvider` is mounted twice — keep it in `src/app/providers.tsx`, drop from `src/components/root-wrapper.tsx`.
- `<Toaster />` is rendered twice — `src/app/[locale]/layout.tsx` and `root-wrapper.tsx`.
- Two toast systems ship. Keep Radix (`src/components/ui/toast.tsx`, `toaster.tsx`, `src/hooks/use-toast.ts`), drop `react-hot-toast`, update `src/hooks/use-toast-messages.ts`. The redesign needs design-system-consistent toasts.

**Collapse i18n to `en` — keep next-intl and the `[locale]` segment.**

Rationale for keeping rather than ripping out: 27 files import next-intl, and the redesign will rewrite those same 27 files — two conflicting large rewrites back to back with no tests. Keeping it touches 4 files instead. Switching `localePrefix` to `"as-needed"` gives clean canonical URLs (`/calendar`) while next-intl auto-redirects `/en/calendar`, so existing bookmarks survive; ripping out `[locale]` would 404 them. Locales are coming back, and the segment costs nothing to keep.

- Single source of truth in `src/i18n/routing.ts`; delete `src/i18n/settings.ts` (or make it a re-export). It currently duplicates the locale list.
- `src/middleware.ts` consumes `routing` instead of rebuilding its own config.
- `localePrefix: "as-needed"`.
- Move the 8 non-`en` files out of `src/messages/` (they stay in git history). Keep RTL/`dir` plumbing as a no-op — `he`/`ar` return later.
- Remove the dead `export const dynamic = "force-dynamic"` at `src/i18n/request.ts:22` (no effect in a request-config module).

**Also here:**

- `src/app/[locale]/layout.tsx` preloads **5 font families** for every visitor. With only `en`, preload Inter and drop Noto Hebrew/Arabic/SC (restore with the locales).
- Fix the `<html>`/`<body>` split — `src/app/layout.tsx` renders `<html>`, `src/app/[locale]/layout.tsx` renders `<body>`. With one locale, render both in `src/app/layout.tsx`. Cheapest moment to do it.
- `src/app/[locale]/layout.tsx:139,149` — hard-coded `https://www.streakcalendar.com` → env-driven `metadataBase` / `openGraph.url` via `NEXT_PUBLIC_SITE_URL ?? VERCEL_URL`.
- Add `loading.tsx` / `error.tsx` / `not-found.tsx` (none exist; `[locale]/layout.tsx` calls `notFound()` with no custom page).
- Update `AGENTS.md` — its "Known Issues" table and the dual-package-manager / Tailwind-v4 items are stale.
- Update `README.md` — it says `npm install` (repo is pnpm) and omits the `npx convex dev` step entirely.

---

## PR #4 — Clerk 7, instance switch, and userId remap ← **highest risk, fully isolated**

Nothing else ships in this PR. Branch `feat/clerk-v7-migration`.

**Code changes (small):**

- `src/app/providers.tsx` uses `afterSignUpUrl` / `afterSignInUrl` / `afterSignOutUrl`. The first two are removed in v7 → `signUpFallbackRedirectUrl` / `signInFallbackRedirectUrl`; `afterSignOutUrl` survives.
- Check `src/components/authentication-wrapper.tsx` for `redirectUrl` props.
- `clerkMiddleware` and `auth.protect()` are unchanged between v6 and v7.
- Set `CLERK_JWT_ISSUER_DOMAIN` on the production Convex deployment to the dev instance issuer.

**Data migration (the actual work):**

1. Add a `by_user` index on `habits` in `convex/schema.ts`. It currently has only `by_calendar` and `scheduledTimer`, so finding a user's habits requires a full scan. Additive and safe.
2. Write `remapUserId({ from, to })` as an **`internalMutation`** — never a public `mutation`. It rewrites `userId` across:
   - `calendars` via `by_user`
   - `habits` via the new `by_user`
   - `completions` via `by_user_and_date`, **paginated** (largest table)
3. Point production at the dev Clerk instance and deploy.
4. Ask each user to sign in once with the same email; read their new `user_xxx` from the Clerk dashboard.
5. Run `remapUserId` per user from the Convex dashboard, using the Phase 0 email → old-ID mapping.

Manual per-user remap is deliberate over an automated email-matching claim flow: with a handful of users it is simpler and adds no new attack surface. (If the user count turns out larger, the automated variant must match on **verified** email only, since the dev instance allows open signup.)

**Dry-run the entire flow against the dev Convex deployment and a Vercel preview before touching production.**

Rollback: **this is the one phase without a clean rollback.** Code reverts fine; re-registered users do not. Mitigations are the Phase 0 exports, the dry run, and doing the switch in a window when the users are reachable.

---

## PR #5 — next-intl 4

Isolated so it can fail independently; a prerequisite for Next 16. Branch `chore/next-intl-v4`.

The codebase already uses the modern surface (`getRequestConfig({requestLocale})`, `defineRouting`, `createNavigation`, `setRequestLocale`), so it dodged every v4 removal. What actually bites:

- v4 requires an explicit `locale` in the object returned from `getRequestConfig` — check `src/i18n/request.ts`.
- Messages become strictly typed via declaration merging. `AbstractIntlMessages` in `src/app/providers.tsx` and `src/components/intl-provider.tsx` will error; declare a global `Messages` type from `messages/en.json`.
- `createMiddleware` should receive `routing` (already done in PR #3).

---

## PR #6 — Next 16 cluster

**Cannot be isolated.** Next 16 defaults to Turbopack for `dev` and `build`; the next-intl v3 plugin in `next.config.mjs` doesn't support it, and Clerk 6 middleware isn't supported on 16. PRs #4 and #5 are hard prerequisites. Branch `chore/next-16`.

Batch together:

- `next` → 16.x
- `eslint-config-next` `15.2.4` → 16 (ships native flat config → **delete `FlatCompat` and the `@eslint/eslintrc` dependency**)
- `eslint` 9 → 10 (trivial once eslint-config-next 16 lands)
- `react` / `react-dom` → 19.2.8
- `convex` → align declared range to 1.42.3 (already installed)

Already handled: `next lint` removed (PR #2); Node ≥ 20.9 (pinned in PR #2); async `params` and `force-dynamic` at `src/app/[locale]/calendars/[calendarId]/page.tsx:31` are already 15-correct.

**PR #6b — `lucide-react` 0.473 → 1.x as its own micro-PR.** A major with icon renames/removals across ~19 files including `src/components/ui/dialog.tsx`, `dropdown-menu.tsx`, `select.tsx`, `toast.tsx`. Bundling it into #6 would give a build failure two candidate causes.

---

## PR #7 — Timezone correctness

Before the redesign, after the upgrades. Branch `fix/timezone-consistency`.

The known open bug: UTC on the frontend, local time on the backend, in `convex/habits.ts` and `src/hooks/use-calendar-data.ts`. This changes **which day a completion belongs to** — a data-semantics change, not a refactor. Fix it against a stable, familiar UI so you can see whether cells moved. After the redesign you couldn't distinguish a timezone bug from a layout change.

Verify against the Phase 0 export before and after, and check a user in a non-UTC offset specifically.

---

## PR #8 — Tailwind 4 (before the redesign)

Branch `chore/tailwind-v4`.

**Why before the redesign:** the migration's success criterion is "looks identical," which is checkable. Redesign first and every v4 regression becomes indistinguishable from an intentional change, with no tests to catch it. You'd also write v3 classes that the codemod then rewrites — and `@tailwindcss/upgrade` is reliable on stock shadcn output, much less so on freshly hand-written layout code. Finally, v4's `@theme` tokens are the substrate a dense design system needs; building a density scale in the JS config and then porting it is waste. The 22 primitives in `src/components/ui/*` get restyled by the redesign, not deleted.

- `src/app/globals.css`: `@tailwind base/components/utilities` → `@import "tailwindcss";`
- `postcss.config.mjs`: `{tailwindcss:{}}` → `{"@tailwindcss/postcss":{}}` + install it. No autoprefixer needed (v4 has it built in — and it was never installed).
- `tailwind.config.ts` → CSS-first `@theme`.
- **The `safelist` regex has no v4 equivalent — and is redundant.** All 345 lines of `src/lib/colors.ts` use literal class strings (`"bg-red-500"`, `"fill-red-500/50 dark:fill-red-500/50"`), so v4's scanner finds them. Grep once for template-literal class construction, then delete the safelist.
- **`tailwindcss-animate` → `tw-animate-css`.** The v3 plugin doesn't work under v4, and `animate-in` / `fade-in-0` / `zoom-in-95` / `slide-in-from-*` appear throughout the Radix primitives.
- `components.json`: set `"tailwind.config": ""` and move `style` from the legacy `"default"` to `"new-york"` so future `shadcn add` emits v4 code. `new-york` is also the denser style — a down payment on the redesign.
- **Utility renames that will bite across `src/components/ui/*`:** `shadow-sm`→`shadow-xs`, `shadow`→`shadow-sm`, `rounded-sm`→`rounded-xs`, `outline-none`→`outline-hidden`, default `ring` width 3px→1px (bare `ring` needs `ring-3`), `bg-opacity-*`/`text-opacity-*` removed, `flex-shrink-0`→`shrink-0`.
- **The one that always surprises:** the default border color changed from `gray-200` to `currentColor`. Every bare `border` changes appearance. Either add the documented compat rule to `globals.css` or make borders explicit (`border-border`).
- Bump `prettier-plugin-tailwindcss` for v4 config resolution.

---

## PR #9+ — Redesign: dense productivity tool

Target feel — compact rows, keyboard-first, tight information density, subtle depth:

```
┌────────────────────────────────────┐
│ ⌘K  Health › Daily          ▸ ▸ ▸  │
├────────────────────────────────────┤
│ ● Morning routine  ▪▪▪▫▪▪▪    7△   │
│ ● Read 30 min      ▪▪▪▪▪▪▪   12△   │
│ ○ Workout          ▪▫▪▪▫▪▪    3▽   │
│ ● Journal          ▪▪▪▪▪▫▪    5△   │
│ ○ Meditate  ⏱ 10m  ▫▪▪▫▫▪▪    2▽   │
├────────────────────────────────────┤
│ 5 habits · 29/35 this week    84%  │
└────────────────────────────────────┘
```

Sequenced in reviewable slices, each its own PR:

1. **Tokens** — density scale, type scale, spacing rhythm, subtle-depth elevation, refined dark mode, on top of the `@theme` substrate from PR #8.
2. **Shell and navigation** — breadcrumb header (`Health › Daily`), compact chrome, summary footer bar (`5 habits · 29/35 this week · 84%`). Touches `src/components/app-header.tsx`, `app-footer.tsx`, `root-wrapper.tsx`.
3. **⌘K command palette** — new primitive; keyboard-first habit toggling, calendar switching, navigation.
4. **Dense calendar and habit views** — compact rows replacing card-heavy layouts. Touches `src/components/calendar/*` and `src/components/habit/*`.
5. **Landing, about, pricing** — `src/app/[locale]/pricing/page.tsx` (268 lines) advertises tiers with no Stripe dependency; decide whether to keep, gate, or remove.

Per `AGENTS.md`: update `changelog.md` under `[Unreleased]` for each PR that affects functionality.

---

## Deferred: TypeScript 7

**Hold at 5.9.x.** Its value proposition is compile speed, and this is 80 files — `tsc --noEmit` runs in seconds, so there's nothing to buy. The real risk is peer-dependency resolution: `eslint-config-next`, `typescript-eslint`, and `next build`'s internal type plugin all pin `typescript` ranges, and a failure there breaks **the CI gate itself**, the asset this whole plan rests on. More importantly, PR #2 exists to create a trustworthy signal; swapping the type checker underneath it while also moving Next, Clerk, next-intl, Tailwind and ESLint means a red gate has one more candidate cause and no clean bisect.

Revisit after the redesign stabilizes, as its own PR, introduced as a **non-blocking parallel CI job** (`tsgo --noEmit` alongside `tsc --noEmit`) for a few weeks before it gates anything.

---

## Batching verdict

| Upgrade                                                             | Isolate or batch                                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `next` 15.1.11 → 15.5.x                                             | **Isolate** (PR #1, security)                                             |
| Clerk 7 + instance switch                                           | **Isolate** — highest risk, carries the data migration                    |
| next-intl 4                                                         | **Isolate** — small, but must be able to fail alone                       |
| Next 16 + eslint-config-next 16 + ESLint 10 + react 19.2.8 + convex | **Batch** — Next 16 is unbuildable without the toolchain moving with it   |
| `lucide-react` 1.x                                                  | **Isolate** (micro-PR) — ~19 files, unrelated failure mode                |
| Tailwind 4                                                          | **Isolate** — purely visual; needs working auth to verify logged-in views |
| TypeScript 7                                                        | **Defer**                                                                 |

---

## Version gap reference (captured 2026-07-25)

| Package               | Declared              | Installed | Latest           |
| --------------------- | --------------------- | --------- | ---------------- |
| `next`                | `15.1.11` (pinned)    | 15.1.11   | 16.2.11          |
| `react` / `react-dom` | `^19.0.0` / `^19.1.0` | 19.2.7    | 19.2.8           |
| `tailwindcss`         | `^3.4.17`             | 3.4.19    | 4.3.3            |
| `@clerk/nextjs`       | `^6.12.12`            | 6.39.6    | 7.6.1            |
| `next-intl`           | `^3.26.3`             | 3.26.5    | 4.13.4           |
| `convex`              | `^1.21.0`             | 1.42.3    | 1.42.3           |
| `eslint`              | `^9`                  | 9.39.5    | 10.8.0           |
| `typescript`          | `^5`                  | 5.9.3     | 7.0.2 (deferred) |
| `lucide-react`        | `^0.473.0`            | —         | 1.26.0           |

Toolchain: node 22.23.1, pnpm 11.15.1.

---

## Verification

**Baseline for every frontend phase:** Vercel deploys are immutable — instant rollback via promote-previous. Convex functions roll back by redeploying the prior git ref. **Convex _data_ does not roll back** — the Phase 0 export is the only recovery path.

Per PR, before merge:

- CI green (`typecheck`, `lint`, `next build`) — from PR #2 onward.
- Vercel preview deploy; walk every route signed-out and signed-in: `/`, `/calendar`, `/calendars/[id]`, `/habits/[id]`, `/about`, `/pricing`.
- Exercise the core loop: create calendar → create habit → mark complete → verify the grid cell fills → delete.
- Exercise the timer (server-side via Convex scheduled functions, documented in `TIMER_MECHANICS.md`): start a timer, reload the page mid-countdown, confirm it survives, confirm auto-increment fires, confirm cancel works.
- Exercise import/export (`src/components/calendar/import-export.tsx`) — it is the documented user-facing backup path.
- `pnpm audit` — confirm the count drops as expected.

Phase-specific:

- **PR #1** — confirm `auth.protect()` now fires: hit `/calendar` signed-out and verify the redirect. Confirm `api.migrations.addPositionsToHabits` no longer exists in `convex/_generated/api.d.ts`.
- **PR #3** — verify `/en/calendar` redirects to `/calendar` in preview (`localePrefix: "as-needed"`).
- **PR #4** — dry-run the full remap against the dev Convex deployment first. After each production remap, sign in as that user and confirm their calendars, habits, and completion history are all present.
- **PR #7** — diff completion dates against the Phase 0 export before and after; check a non-UTC user specifically.
- **PR #8** — walk every route in a preview side by side with production and compare visually. Pay attention to bare `border` usages and focus rings.

Per `AGENTS.md`: never commit to `main`; every phase is a feature branch → PR. Ask before running lint/build/typecheck locally and before committing.
