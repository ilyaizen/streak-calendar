import { v } from "convex/values";

import { components, internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { MutationCtx, internalMutation } from "./_generated/server";
import { vGithubProfile } from "@convex-dev/auth/methods/github/server";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";

/**
 * Moves rows that still carry a Clerk user id onto the Convex Auth user id.
 *
 * `legacyUsers` maps an email to a Clerk id. `claimLegacyData` runs only after
 * the sign-in provider verified that email (see `auth.ts`). The rewrite runs in
 * bounded batches, one table per step, and each batch reschedules itself until
 * its table has no rows left under the Clerk id.
 */

const REWRITE_BATCH_SIZE = 200;

const STEPS = ["calendars", "habits", "completions"] as const;
type Step = (typeof STEPS)[number];

/**
 * Records a Clerk account for an email. Run from the Convex dashboard or a
 * migration script, never from a client. Idempotent for the same pair.
 */
export const importLegacyUser = internalMutation({
  args: { email: v.string(), clerkUserId: v.string() },
  handler: async (ctx, { email, clerkUserId }) => {
    const normalized = email.trim().toLowerCase();
    const existing = await ctx.db
      .query("legacyUsers")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .collect();
    if (existing.some((row) => row.clerkUserId === clerkUserId)) return null;
    await ctx.db.insert("legacyUsers", { email: normalized, clerkUserId });
    return null;
  },
});

/**
 * Claims every unclaimed legacy account for a verified email and schedules the
 * rewrite of its rows.
 */
export const claimLegacyData = internalMutation({
  args: { userId: v.id("users"), email: v.string() },
  handler: async (ctx, { userId, email }) => {
    const rows = await ctx.db
      .query("legacyUsers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect();

    for (const row of rows) {
      if (row.claimedBy !== undefined) continue;
      await ctx.db.patch(row._id, { claimedBy: userId });
      await ctx.scheduler.runAfter(0, internal.legacy.rewriteLegacyBatch, {
        clerkUserId: row.clerkUserId,
        userId,
        step: "calendars",
      });
    }
    return null;
  },
});

/**
 * Rewrites up to REWRITE_BATCH_SIZE rows of one table. A full batch schedules
 * the same step again, a short one schedules the next step. Rewritten rows no
 * longer match `clerkUserId`, so no cursor is needed.
 */
export const rewriteLegacyBatch = internalMutation({
  args: {
    clerkUserId: v.string(),
    userId: v.id("users"),
    step: v.union(v.literal("calendars"), v.literal("habits"), v.literal("completions")),
  },
  handler: async (ctx, { clerkUserId, userId, step }) => {
    const processed = await rewriteStep(ctx, step, clerkUserId, userId);

    if (processed === REWRITE_BATCH_SIZE) {
      await scheduleStep(ctx, clerkUserId, userId, step);
      return null;
    }
    const next = STEPS[STEPS.indexOf(step) + 1];
    if (next !== undefined) {
      await scheduleStep(ctx, clerkUserId, userId, next);
    }
    return null;
  },
});

async function rewriteStep(
  ctx: MutationCtx,
  step: Step,
  clerkUserId: string,
  userId: string
): Promise<number> {
  if (step === "calendars") {
    const rows = await ctx.db
      .query("calendars")
      .withIndex("by_user", (q) => q.eq("userId", clerkUserId))
      .take(REWRITE_BATCH_SIZE);
    for (const row of rows) await ctx.db.patch(row._id, { userId });
    return rows.length;
  }
  if (step === "habits") {
    const rows = await ctx.db
      .query("habits")
      .withIndex("by_user", (q) => q.eq("userId", clerkUserId))
      .take(REWRITE_BATCH_SIZE);
    for (const row of rows) await ctx.db.patch(row._id, { userId });
    return rows.length;
  }
  const rows = await ctx.db
    .query("completions")
    .withIndex("by_user_and_date", (q) => q.eq("userId", clerkUserId))
    .take(REWRITE_BATCH_SIZE);
  for (const row of rows) await ctx.db.patch(row._id, { userId });
  return rows.length;
}

async function scheduleStep(
  ctx: MutationCtx,
  clerkUserId: string,
  userId: Id<"users">,
  step: Step
): Promise<void> {
  await ctx.scheduler.runAfter(0, internal.legacy.rewriteLegacyBatch, {
    clerkUserId,
    userId,
    step,
  });
}

/**
 * Schedules the claim for a verified email. The claim only moves rows whose
 * email matches the normalized form that `importLegacyUser` stored.
 */
async function scheduleClaim(
  ctx: MutationCtx,
  userId: Id<"users">,
  email: string,
): Promise<void> {
  await ctx.scheduler.runAfter(0, internal.legacy.claimLegacyData, {
    userId,
    email: email.trim().toLowerCase(),
  });
}

/** Claims legacy data for a Google account whose email Google verified. */
export const claimOnGoogleSignIn = internalMutation({
  args: {
    method: v.object({ name: v.literal("google"), profile: vGoogleProfile }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, { method, userId }) => {
    const { email, emailVerified } = method.profile;
    if (emailVerified && email !== undefined) {
      await scheduleClaim(ctx, userId, email);
    }
    return null;
  },
});

/** Claims legacy data for a GitHub account whose email GitHub verified. */
export const claimOnGithubSignIn = internalMutation({
  args: {
    method: v.object({ name: v.literal("github"), profile: vGithubProfile }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, { method, userId }) => {
    const { email, emailVerified } = method.profile;
    if (emailVerified && email !== undefined) {
      await scheduleClaim(ctx, userId, email);
    }
    return null;
  },
});

/**
 * Claims legacy data for a sign-in by email link. The email component records
 * an address only after the link proves ownership, so its primary address is
 * verified.
 */
export const claimOnEmailMagicLinkSignIn = internalMutation({
  args: {
    method: v.object({ name: v.literal("emailMagicLink"), profile: v.object({}) }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, { userId }) => {
    const email = await ctx.runQuery(
      components.authEmail.verifiedEmails.getPrimaryEmail,
      { userId },
    );
    if (email !== null) {
      await ctx.db.patch(userId, { email });
      await scheduleClaim(ctx, userId, email);
    }
    return null;
  },
});
