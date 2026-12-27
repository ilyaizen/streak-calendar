// Exports verified primary emails and Clerk user ids from Clerk's Backend API.
// Usage: CLERK_SECRET_KEY=... node scripts/migration/export-clerk-users.mjs
// Output: scripts/migration/out/clerk-users.jsonl (one {"email","clerkUserId"} per line).
// Contains personal data: the out/ directory is gitignored; delete it after import.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const secretKey = process.env.CLERK_SECRET_KEY;
if (!secretKey) throw new Error("CLERK_SECRET_KEY is required");
const apiBase = process.env.CLERK_API_URL ?? "https://api.clerk.com";
const pageSize = 500;

const outFile = join(dirname(fileURLToPath(import.meta.url)), "out", "clerk-users.jsonl");

async function fetchPage(offset) {
  const response = await fetch(`${apiBase}/v1/users?limit=${pageSize}&offset=${offset}&order_by=created_at`, {
    headers: { Authorization: `Bearer ${secretKey}` },
  });
  if (!response.ok) throw new Error(`Clerk API ${response.status} at offset ${offset}`);
  return response.json();
}

const rows = [];
let skipped = 0;
for (let offset = 0; ; offset += pageSize) {
  const users = await fetchPage(offset);
  for (const user of users) {
    const primary = user.email_addresses?.find((address) => address.id === user.primary_email_address_id);
    if (primary?.verification?.status !== "verified") {
      skipped += 1;
      continue;
    }
    rows.push({ email: primary.email_address, clerkUserId: user.id });
  }
  if (users.length < pageSize) break;
}

await mkdir(dirname(outFile), { recursive: true });
await writeFile(outFile, rows.map((row) => JSON.stringify(row)).join("\n") + (rows.length ? "\n" : ""));
console.log(`exported ${rows.length} verified users, skipped ${skipped} without a verified primary email -> ${outFile}`);
