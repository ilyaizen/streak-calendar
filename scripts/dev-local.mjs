// One-command local stack: self-hosted Convex backend in Docker plus `next dev`.
// No external accounts. Sign-in emails never leave the machine: the Resend key
// is a placeholder, and `link` reads the email body from the local backend.
//
// Usage: node scripts/dev-local.mjs [up|link|down]   (see docs/deployment.md, section 9)

import { spawnSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env.dev-local");
const convexBin = path.join(root, "node_modules", "convex", "bin", "main.js");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

// Fixed loopback origins. Never read from .env.dev-local or the shell, so this
// script cannot be pointed at a remote backend.
const CONVEX_HOST = "127.0.0.1";
const CONVEX_API = `http://${CONVEX_HOST}:3210`;
const CONVEX_SITE = `http://${CONVEX_HOST}:3211`;
const APP_PORT_START = 3000;

// Required by convex/auth.ts, convex/billing.ts and convex/convex.config.ts.
// Placeholders only: Google/GitHub/Polar sign-in and billing do not work locally.
const PLACEHOLDERS = {
  AUTH_GOOGLE_CLIENT_ID: "local-placeholder",
  AUTH_GOOGLE_CLIENT_SECRET: "local-placeholder",
  AUTH_GITHUB_CLIENT_ID: "local-placeholder",
  AUTH_GITHUB_CLIENT_SECRET: "local-placeholder",
  RESEND_API_KEY: "re_local_placeholder",
  AUTH_EMAIL_FROM: "local@localhost.invalid",
  POLAR_ORGANIZATION_TOKEN: "local-placeholder",
  POLAR_WEBHOOK_SECRET: "local-placeholder",
  POLAR_PRODUCT_ID: "local-placeholder",
  POLAR_SERVER: "sandbox",
};

function fail(message) {
  console.error(`dev:local: ${message}`);
  process.exit(1);
}

function readEnvFile() {
  const values = {};
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = /^([A-Z_]+)=(.*)$/.exec(line);
    if (match) values[match[1]] = match[2];
  }
  return values;
}

function writeEnvFile(values) {
  const lines = [
    "# Written by `pnpm dev:local`. Local-only secrets for the self-hosted stack. Gitignored.",
    ...Object.entries(values).map(([key, value]) => `${key}=${value}`),
  ];
  writeFileSync(envFile, `${lines.join("\n")}\n`);
}

function dockerRunning() {
  return spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], { stdio: "ignore" }).status === 0;
}

function compose(args, options = {}) {
  return spawnSync("docker", ["compose", "-f", "docker-compose.yml", "-f", "docker-compose.local.yml", "--env-file", envFile, ...args], {
    cwd: root,
    stdio: options.capture ? ["ignore", "pipe", "inherit"] : "inherit",
    encoding: "utf8",
  });
}

// Child env: the project's .env.local and .env may hold old cloud credentials.
// Explicit overrides win over dotenv files, and CONVEX_DEPLOYMENT="" stops the
// CLI from picking a cloud deployment from them.
function localEnv(admin, port) {
  const env = { ...process.env };
  delete env.CONVEX_DEPLOY_KEY;
  return {
    ...env,
    CONVEX_DEPLOYMENT: "",
    CONVEX_SELF_HOSTED_URL: CONVEX_API,
    CONVEX_SELF_HOSTED_ADMIN_KEY: admin,
    NEXT_PUBLIC_CONVEX_URL: CONVEX_API,
    NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
  };
}

function convex(env, args) {
  const result = spawnSync(process.execPath, [convexBin, ...args], {
    cwd: root,
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status !== 0) fail(`convex ${args[0]} failed:\n${result.stderr || result.stdout}`);
  return result.stdout;
}

function canListen(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.listen(port, CONVEX_HOST, () => server.close(() => resolve(true)));
  });
}

async function freePort(start) {
  for (let port = start; port < start + 50; port++) {
    if (await canListen(port)) return port;
  }
  return fail(`no free port between ${start} and ${start + 49}`);
}

function requireEnvFile() {
  if (!existsSync(envFile)) fail("no .env.dev-local yet. Run `pnpm dev:local` first.");
  return readEnvFile();
}

async function up() {
  if (!dockerRunning()) fail("Docker is not running. Start Docker Desktop and retry.");

  if (!existsSync(envFile)) {
    writeEnvFile({
      INSTANCE_NAME: "streak-calendar-local",
      INSTANCE_SECRET: randomBytes(32).toString("hex"),
      CONVEX_CLOUD_ORIGIN: CONVEX_API,
      CONVEX_SITE_ORIGIN: CONVEX_SITE,
      DO_NOT_REQUIRE_SSL: "true",
      NEXT_PUBLIC_CONVEX_URL: CONVEX_API,
      NEXT_PUBLIC_SITE_URL: `http://localhost:${APP_PORT_START}`,
    });
  }
  const values = readEnvFile();

  if (compose(["up", "-d", "--wait", "convex-backend"]).status !== 0) fail("docker compose up failed.");

  if (!values.CONVEX_SELF_HOSTED_ADMIN_KEY) {
    const result = compose(["exec", "-T", "convex-backend", "./generate_admin_key.sh"], { capture: true });
    const key = result.stdout.trim().split(/\r?\n/).pop();
    if (result.status !== 0 || !key) fail("could not generate the admin key.");
    values.CONVEX_SELF_HOSTED_ADMIN_KEY = key;
    writeEnvFile(values);
  }

  const port = await freePort(APP_PORT_START);
  const env = localEnv(values.CONVEX_SELF_HOSTED_ADMIN_KEY, port);

  const existing = new Set(
    convex(env, ["env", "list", "--names-only"])
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^[A-Z][A-Z0-9_]*$/.test(line)),
  );
  for (const [name, value] of Object.entries(PLACEHOLDERS)) {
    if (!existing.has(name)) convex(env, ["env", "set", name, value]);
  }
  // SITE_URL must match the port Next actually binds, so it is set on every run.
  convex(env, ["env", "set", "SITE_URL", `http://localhost:${port}`]);

  convex(env, ["deploy", "--yes"]);

  console.log(`\nStreak Calendar: http://localhost:${port}`);
  console.log("Sign-in emails: run `pnpm dev:local:link` to print the latest link.");
  console.log("Stop the stack with `pnpm dev:local:down` (data is kept). Ctrl+C stops the app only.\n");

  const next = spawn(process.execPath, [nextBin, "dev", "-H", "localhost", "-p", String(port)], {
    cwd: root,
    env,
    stdio: "inherit",
  });
  next.on("exit", (code) => process.exit(code ?? 0));
}

function link() {
  const values = requireEnvFile();
  const env = localEnv(values.CONVEX_SELF_HOSTED_ADMIN_KEY, APP_PORT_START);

  // An empty table prints a sentence, not JSON.
  const rows = convex(env, ["data", "emails", "--component", "resend", "--limit", "1", "--format", "jsonArray"]).trim();
  const [latest] = rows.startsWith("[") ? JSON.parse(rows) : [];
  if (!latest) fail("no emails yet. Request a link at /sign-in first.");

  const email = JSON.parse(
    convex(env, ["run", "--component", "resend", "lib:get", JSON.stringify({ emailId: latest._id })]),
  );
  const body = `${email.text ?? ""}\n${email.html ?? ""}`;
  const url = /https?:\/\/[^\s"'<>]+\/sign-in-with-link[^\s"'<>]*/.exec(body)?.[0];
  if (!url) fail("the latest email has no sign-in link.");
  console.log(url);
}

function down() {
  if (!existsSync(envFile)) {
    console.log("dev:local: nothing to stop (no .env.dev-local).");
    return;
  }
  if (compose(["down"]).status !== 0) fail("docker compose down failed.");
}

const commands = { up, link, down };
const command = process.argv[2] ?? "up";
if (!commands[command]) fail(`unknown command "${command}". Use up, link or down.`);
await commands[command]();
