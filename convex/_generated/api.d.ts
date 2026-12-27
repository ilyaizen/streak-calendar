/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type { ComponentApi as AuthApi } from "@convex-dev/auth/_generated/component.js";
import type { ComponentApi as AuthEmailApi } from "@convex-dev/auth/components/email/_generated/component.js";
import type { ComponentApi as AuthGithubApi } from "@convex-dev/auth/components/github/_generated/component.js";
import type { ComponentApi as AuthGoogleApi } from "@convex-dev/auth/components/google/_generated/component.js";
import type { ComponentApi as PolarApi } from "@convex-dev/polar/_generated/component.js";
import type { ComponentApi as ResendApi } from "@convex-dev/resend/_generated/component.js";
import type * as auth from "../auth.js";
import type * as billing from "../billing.js";
import type * as calendars from "../calendars.js";
import type * as calendar_sync from "../calendar_sync.js";
import type * as entitlements from "../entitlements.js";
import type * as habits from "../habits.js";
import type * as legacy from "../legacy.js";
import type * as lib_calendarAccess from "../lib/calendarAccess.js";
import type * as migrations from "../migrations.js";
import type * as users from "../users.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  billing: typeof billing;
  calendars: typeof calendars;
  calendar_sync: typeof calendar_sync;
  entitlements: typeof entitlements;
  habits: typeof habits;
  legacy: typeof legacy;
  lib_calendarAccess: typeof lib_calendarAccess;
  migrations: typeof migrations;
  users: typeof users;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: AuthApi;
  authEmail: AuthEmailApi;
  authGithub: AuthGithubApi;
  authGoogle: AuthGoogleApi;
  polar: PolarApi;
  resend: ResendApi;
};
