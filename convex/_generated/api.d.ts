/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as billing from "../billing.js";
import type * as calendar_sync from "../calendar_sync.js";
import type * as calendars from "../calendars.js";
import type * as entitlements from "../entitlements.js";
import type * as habits from "../habits.js";
import type * as http from "../http.js";
import type * as legacy from "../legacy.js";
import type * as lib_calendar_access from "../lib/calendar_access.js";
import type * as lib_local_day from "../lib/local_day.js";
import type * as migrations from "../migrations.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  billing: typeof billing;
  calendar_sync: typeof calendar_sync;
  calendars: typeof calendars;
  entitlements: typeof entitlements;
  habits: typeof habits;
  http: typeof http;
  legacy: typeof legacy;
  "lib/calendar_access": typeof lib_calendar_access;
  "lib/local_day": typeof lib_local_day;
  migrations: typeof migrations;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authEmail: import("@convex-dev/auth/components/email/_generated/component.js").ComponentApi<"authEmail">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
  polar: import("@convex-dev/polar/_generated/component.js").ComponentApi<"polar">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
  authGithub: import("@convex-dev/auth/components/github/_generated/component.js").ComponentApi<"authGithub">;
};
