import { getAuthUserId } from "@convex-dev/auth/server";
import { Polar } from "@convex-dev/polar";
import { ConvexError, v } from "convex/values";

import { components, internal } from "./_generated/api";
import { action, internalQuery, query } from "./_generated/server";
import type { ActionCtx } from "./_generated/server";
import type { GenericActionCtx, GenericDataModel } from "convex/server";
import { loadCalendarState } from "./entitlements";
import { hasPaidSubscription } from "./lib/calendar_access";

export const ALREADY_SUBSCRIBED = "ALREADY_SUBSCRIBED";
export const EMAIL_REQUIRED = "EMAIL_REQUIRED";
export const NOT_AUTHENTICATED = "NOT_AUTHENTICATED";

type BillingUser = { userId: string; email: string };

/** Resolves the signed-in user and the email Polar needs for checkout. */
async function currentBillingUser(ctx: ActionCtx): Promise<BillingUser> {
  const user = await ctx.runQuery(internal.billing.currentUser, {});
  if (user === null) throw new ConvexError({ code: NOT_AUTHENTICATED });
  if (!user.email) throw new ConvexError({ code: EMAIL_REQUIRED });
  return { userId: user.userId, email: user.email };
}

// The Polar client reads POLAR_WEBHOOK_SECRET for webhook verification and
// POLAR_ORGANIZATION_TOKEN (via the component) for API calls.
export const polar = new Polar(components.polar, {
  getUserInfo: async (ctx) => {
    // SAFETY: Polar's ctx is the same Convex action context at runtime; it differs
    // only in its generic DataModel, which currentBillingUser never reads.
    const { userId, email } = await currentBillingUser(ctx as ActionCtx);
    return { userId, email };
  },
});

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const currentUser = internalQuery({
  args: {},
  returns: v.union(
    v.object({ userId: v.id("users"), email: v.optional(v.string()) }),
    v.null()
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    return user === null ? null : { userId, email: user.email };
  },
});

export const status = query({
  args: {},
  returns: v.object({
    plan: v.union(v.literal("free"), v.literal("paid")),
    limit: v.number(),
    count: v.number(),
    canCreateCalendar: v.boolean(),
    lockedCalendarIds: v.array(v.id("calendars")),
  }),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new ConvexError({ code: NOT_AUTHENTICATED });
    const state = await loadCalendarState(ctx, userId);
    return {
      plan: state.plan,
      limit: state.limit,
      count: state.count,
      canCreateCalendar: state.count < state.limit,
      lockedCalendarIds: state.lockedIds,
    };
  },
});

export const createCheckout = action({
  args: {},
  returns: v.object({ url: v.string() }),
  handler: async (ctx) => {
    const { userId, email } = await currentBillingUser(ctx);
    const subscriptions = await ctx.runQuery(components.polar.lib.listUserSubscriptions, { userId });
    if (hasPaidSubscription(subscriptions, Date.now())) throw new ConvexError({ code: ALREADY_SUBSCRIBED });
    const siteUrl = requireEnv("SITE_URL");
    const { url } = await polar.createCheckoutSession(ctx, {
      productIds: [requireEnv("POLAR_PRODUCT_ID")],
      userId,
      email,
      origin: siteUrl,
      successUrl: `${siteUrl}/calendar?checkout=success`,
    });
    return { url };
  },
});

export const createCustomerPortal = action({
  args: {},
  returns: v.object({ url: v.string() }),
  handler: async (ctx) => {
    const { userId } = await currentBillingUser(ctx);
    const erased: unknown = ctx;
    // SAFETY: Polar's ctx is the same Convex action context at runtime; it differs
    // only in its generic DataModel, which the portal session reads by userId.
    const portalCtx = erased as GenericActionCtx<GenericDataModel>;
    return polar.createCustomerPortalSession(portalCtx, {
      userId,
      returnUrl: `${requireEnv("SITE_URL")}/calendar`,
    });
  },
});
