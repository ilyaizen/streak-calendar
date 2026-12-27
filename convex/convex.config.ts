import { defineApp } from "convex/server";
import { v } from "convex/values";
import authCore from "@convex-dev/auth/convex.config";
import authEmail from "@convex-dev/auth/components/email/convex.config";
import authGithub from "@convex-dev/auth/components/github/convex.config";
import authGoogle from "@convex-dev/auth/components/google/convex.config";
import resend from "@convex-dev/resend/convex.config";
import polar from "@convex-dev/polar/convex.config.js";

const app = defineApp({
  env: {
    AUTH_GOOGLE_CLIENT_ID: v.string(),
    AUTH_GOOGLE_CLIENT_SECRET: v.string(),
    AUTH_GITHUB_CLIENT_ID: v.string(),
    AUTH_GITHUB_CLIENT_SECRET: v.string(),
    POLAR_ORGANIZATION_TOKEN: v.string(),
    POLAR_SERVER: v.optional(v.union(v.literal("sandbox"), v.literal("production"))),
  },
});

app.use(authCore);
app.use(authEmail);
app.use(resend);
app.use(polar, {
  env: {
    POLAR_ORGANIZATION_TOKEN: app.env.POLAR_ORGANIZATION_TOKEN,
    POLAR_SERVER: app.env.POLAR_SERVER,
  },
});
app.use(authGoogle, {
  httpPrefix: "/oauth/google",
  env: {
    CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET,
  },
});
app.use(authGithub, {
  httpPrefix: "/oauth/github",
  env: {
    CLIENT_ID: app.env.AUTH_GITHUB_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GITHUB_CLIENT_SECRET,
  },
});

export default app;
