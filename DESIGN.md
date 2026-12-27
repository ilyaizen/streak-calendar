# Design: Coral

Warm stationery look. Desk-colored page, cotton sheets, coral as the brand color.

## Tokens

Defined in `src/app/globals.css` as OKLCH channel triplets (`L C H`). `tailwind.config.ts` wraps them in `oklch(var(--x) / <alpha-value>)`. Use semantic classes only (`bg-card`, `text-muted-foreground`, `text-coral`). Never hard-code colors in components.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | desk 94.3% | ink-desk 18% | page |
| `card` / `popover` | cotton 98.8% | 26% | sheets |
| `secondary` | paper 97% | 22% | secondary surfaces |
| `muted` / `accent` | paper-3 91.5% | 30% | hover, quiet fills |
| `foreground` | ink 21% | 94% | text |
| `muted-foreground` | 47% | 69% | secondary text |
| `primary` / `coral` | coral 54% | coral 72% | buttons, brand, check marks, focus |
| `primary-foreground` | cotton | desk 18% | text on primary |
| `coral-soft` | 74% | 62% | done fills |
| `paid` | 55.5% | 62% | paid marker |
| `border` / `rule` | 87% | 36% | hairlines |
| `input` | 62% | 55% | field borders (3:1 vs. card) |
| `destructive` | 50% | 70% | errors |

Contrast: text pairs meet WCAG AA. Light: cotton on coral 5.3:1, coral text on desk 4.6:1. Dark: desk on coral 7.2:1. Do not put ink text on coral.

## Brand

Red (coral, X mark) is the default. Green (check mark) is the alternative: `<html data-brand="green">` swaps only the brand tokens (`primary`, `ring`, `coral`, `coral-soft`), set by `src/lib/brand.ts` and persisted in localStorage. The init script in `layout.tsx` applies it before paint. Green values: light `48% 0.13 152` on desk ~5.2:1; dark `74% 0.13 152` with desk ink ~8:1. Marks come from `BrandMark` (`src/components/ui/brand-mark.tsx`), which renders both shapes and lets CSS pick one. Calendar colors and `destructive` never change with the brand.

## Shape and depth

- Radius: `rounded-lg` 10px (cards), `rounded-md` 8px (fields), `rounded-full` (buttons, nav pills).
- Depth: `shadow-edge` (1px lip plus hairline). Sheets may use `shadow-sheet`. No blur or gradient shadows.
- Background is flat. No grid or gradient overlays on the page.

## Type

- UI and headings: General Sans (400/500/600), loaded from the Fontshare stylesheet in `src/app/layout.tsx`. Font files are not committed.
- Numbers and dates: Geist Mono (`font-mono`), via `next/font`.

## Rules

- Calendar colors stay user-chosen (`COLOR_VALUES` in `src/lib/colors.ts`). Coral is only the brand and primary color.
- Dark mode is the `.dark` class. Every token has a dark value.
- Focus: `focus-visible:outline-2 focus-visible:outline-ring`.
- Motion: respect `prefers-reduced-motion` (`motion-reduce:` and the media query in `globals.css`).
- Icon-only buttons need `aria-label`.
- Mobile first. Check 390px and 1280px.
- Strings live in `src/messages/en.json`.
