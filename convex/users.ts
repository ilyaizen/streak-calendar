import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { vGithubProfile } from "@convex-dev/auth/methods/github/server";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { internalMutation, query } from "./_generated/server";

/**
 * Profile of the signed-in user, or null when signed out.
 */
export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const user = await ctx.db.get(userId);
    if (!user) return null;

    return {
      name: user.name ?? null,
      email: user.email ?? null,
      image: user.image ?? null,
    };
  },
});

/**
 * Creates the app user for a new Google identity. The email is stored only
 * when Google attested it as verified.
 */
export const createUserGoogle = internalMutation({
  args: {
    method: v.object({ name: v.literal("google"), profile: vGoogleProfile }),
  },
  returns: v.id("users"),
  handler: async (ctx, { method }) => {
    const { profile } = method;
    return await ctx.db.insert("users", {
      name: profile.name,
      image: profile.picture,
      email: profile.emailVerified ? profile.email : undefined,
    });
  },
});

/**
 * Creates the app user for a new GitHub identity. GitHub reports the email
 * only when it is verified.
 */
export const createUserGithub = internalMutation({
  args: {
    method: v.object({ name: v.literal("github"), profile: vGithubProfile }),
  },
  returns: v.id("users"),
  handler: async (ctx, { method }) => {
    const { profile } = method;
    return await ctx.db.insert("users", {
      name: profile.login,
      image: profile.avatarUrl,
      email: profile.emailVerified ? profile.email : undefined,
    });
  },
});

/**
 * Creates the app user for a sign-in by email link. The address is recorded
 * by the email component, which the claim reads at sign-in.
 */
export const createUserEmailMagicLink = internalMutation({
  args: {
    method: v.object({ name: v.literal("emailMagicLink"), profile: v.object({}) }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    return await ctx.db.insert("users", {});
  },
});
