import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const repoRoot = fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, "");

// Gate-only: Next.js owns development and production bundling.
const toolingIgnores = [
  ".agent/**",
  ".agents/**",
  ".claude/**",
  ".codex/**",
  ".continue/**",
  ".cursor/**",
  ".gemini/**",
  ".opencode/**",
  ".pi/**",
  ".roo/**",
  ".windsurf/**",
  ".hermes/**",
  ".impeccable/**",
  ".kilo/**",
  ".reasonix/**",
  "tools/oxlint/anti-slop/**",
];

const generatedIgnores = [
  ".next/**",
  "out/**",
  "build/**",
  "coverage/**",
  "next-env.d.ts",
  "convex/_generated/**",
];

export default defineConfig({
  fmt: {
    indentWidth: 2,
    lineWidth: 120,
    quoteStyle: "double",
    trailingComma: "es5",
    semi: true,
    ignorePatterns: [...generatedIgnores, ...toolingIgnores],
  },
  lint: {
    ignorePatterns: [...generatedIgnores, ...toolingIgnores],
    jsPlugins: [{ name: "anti-slop", specifier: "./tools/oxlint/anti-slop/index.ts" }],
    rules: {
      "anti-slop/no-chained-type-assertions": "error",
      "anti-slop/no-conditional-empty-object-spread": "error",
      "anti-slop/no-known-value-widening": "error",
      "anti-slop/no-module-mocking": "error",
      "anti-slop/no-object-parameters": "error",
      "anti-slop/no-reflect-apply": "error",
      "anti-slop/no-reflect-get": "error",
      "anti-slop/no-runtime-typeof": "error",
      "anti-slop/no-shape-in-symbol-names": "error",
      "anti-slop/no-unknown-parameters": "error",
      "anti-slop/no-unknown-returns": "error",
      "anti-slop/no-unknown-type-aliases": "error",
      "anti-slop/no-unsafe-dictionary-type": "error",
      "anti-slop/no-widen-then-assert": "error",
      "anti-slop/require-safety-comment-for-type-assertion": "error",
    },
  },
  resolve: {
    alias: [{ find: /^@server\//, replacement: `${repoRoot}/` }],
  },
  test: {
    include: ["src/**/*.{test,spec}.{ts,tsx,js,jsx}", "convex/**/*.{test,spec}.{ts,js}"],
    environment: "node",
  },
});
