import type { Config } from "tailwindcss";

/*
  Colors read OKLCH channel tokens defined in src/app/globals.css ("L C H").
  Keep every token in that file; DESIGN.md lists the palette and rules.
*/
const color = (name: string) => `oklch(var(--${name}) / <alpha-value>)`;

export default {
  theme: {
    extend: {
      fontFamily: {
        sans: ["General Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        background: color("background"),
        foreground: color("foreground"),
        card: {
          DEFAULT: color("card"),
          foreground: color("card-foreground"),
        },
        popover: {
          DEFAULT: color("popover"),
          foreground: color("popover-foreground"),
        },
        primary: {
          DEFAULT: color("primary"),
          foreground: color("primary-foreground"),
        },
        secondary: {
          DEFAULT: color("secondary"),
          foreground: color("secondary-foreground"),
        },
        muted: {
          DEFAULT: color("muted"),
          foreground: color("muted-foreground"),
        },
        accent: {
          DEFAULT: color("accent"),
          foreground: color("accent-foreground"),
        },
        destructive: {
          DEFAULT: color("destructive"),
          foreground: color("destructive-foreground"),
        },
        border: color("border"),
        input: color("input"),
        ring: color("ring"),
        coral: {
          DEFAULT: color("coral"),
          soft: color("coral-soft"),
        },
        paid: color("paid"),
        rule: {
          DEFAULT: color("rule"),
          strong: color("rule-strong"),
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        edge: "var(--shadow-edge)",
        sheet: "var(--shadow-sheet)",
      },
    },
  },
} satisfies Config;
