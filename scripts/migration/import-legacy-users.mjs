// Fills the self-hosted `legacyUsers` table from the Clerk export.
// Usage: CONVEX_SELF_HOSTED_URL=... CONVEX_SELF_HOSTED_ADMIN_KEY=... node scripts/migration/import-legacy-users.mjs [file]
// Idempotent: importLegacyUser skips rows that already exist.
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";

const url = process.env.CONVEX_SELF_HOSTED_URL;
const adminKey = process.env.CONVEX_SELF_HOSTED_ADMIN_KEY;
if (!url || !adminKey) throw new Error("CONVEX_SELF_HOSTED_URL and CONVEX_SELF_HOSTED_ADMIN_KEY are required");

const defaultFile = join(dirname(fileURLToPath(import.meta.url)), "out", "clerk-users.jsonl");
const file = process.argv[2] ?? defaultFile;

const importLegacyUser = makeFunctionReference("legacy:importLegacyUser");
const client = new ConvexHttpClient(url);
client.setAdminAuth(adminKey);

const lines = (await readFile(file, "utf8")).split("\n").filter((line) => line.trim() !== "");
for (const line of lines) {
  const { email, clerkUserId } = JSON.parse(line);
  await client.mutation(importLegacyUser, { email, clerkUserId });
}
console.log(`imported ${lines.length} legacy user rows from ${file}`);
