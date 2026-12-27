import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
// Default export, not the module namespace — passing the namespace made every
// `check-file/*` rule unresolvable, so none of them ever ran.
import checkFile from "eslint-plugin-check-file";
import prettier from "eslint-config-prettier/flat";

// A flat array, not a Promise. `export default createConfig()` exported a
// pending Promise, which ESLint cannot read as a config.
const config = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "convex/_generated/**",
      "next-env.d.ts",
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
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  prettier,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: {
      "check-file": checkFile,
    },
    rules: {
      "prefer-arrow-callback": ["error"],
      "prefer-template": ["error"],
      semi: ["error"],
      quotes: ["error", "double"],
      "check-file/filename-naming-convention": [
        "error",
        {
          "**/*.{ts,tsx}": "KEBAB_CASE",
        },
        {
          ignoreMiddleExtensions: true,
        },
      ],
    },
  },
  {
    // Convex module paths are API identifiers: only letters, digits, `_` and `.`
    // are allowed, so convex/ files use snake_case (matching calendar_sync.ts).
    files: ["convex/**/*.{ts,tsx}"],
    plugins: {
      "check-file": checkFile,
    },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        {
          "convex/**/*.{ts,tsx}": "SNAKE_CASE",
        },
        {
          ignoreMiddleExtensions: true,
        },
      ],
    },
  },
  {
    files: ["src/**"],
    plugins: {
      "check-file": checkFile,
    },
    rules: {
      // Was `"src/**/!^[.*"`, which is not a valid glob, so the rule silently
      // matched nothing. NEXT_JS_APP_ROUTER_CASE is kebab-case plus the App
      // Router's dynamic segments and route groups (`[locale]`, `(group)`).
      "check-file/folder-naming-convention": [
        "error",
        {
          "src/**/": "NEXT_JS_APP_ROUTER_CASE",
        },
      ],
    },
  },
];

export default config;
