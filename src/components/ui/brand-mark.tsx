import { cn } from "@/lib/utils";
import type { Brand } from "@/lib/brand";

/** Red brand mark: the X. Filled single path on a 15x15 grid. */
export const xMarkPath =
  "M14.12 9.87a3.024 3.024 0 0 1 0 4.26c-.6.57-1.35.87-2.13.87s-1.53-.3-2.13-.87l-2.37-2.37-2.37 2.37c-.6.57-1.35.87-2.13.87s-1.53-.3-2.13-.87a3.024 3.024 0 0 1 0-4.26L3.23 7.5.88 5.13C-.29 3.97-.29 2.05.88.88a3.012 3.012 0 0 1 4.25 0L7.5 3.25 9.87.88a3.024 3.024 0 0 1 4.26 0 3.024 3.024 0 0 1 0 4.26l-2.37 2.37 2.37 2.37Z";

/** Green brand mark: a 45°/-45° check (1:2 arms, 90° elbow) with the X's 3.7-unit stroke and round caps, outlined as one fill. */
export const checkMarkPath =
  "M4.05 6.19L5.92 8.05L10.95 3.02A1.85 1.85 0 0 1 13.56 5.64L7.22 11.98A1.85 1.85 0 0 1 4.61 11.98L1.44 8.81A1.85 1.85 0 0 1 4.05 6.19Z";

export function brandMarkPath(brand: Brand) {
  return brand === "green" ? checkMarkPath : xMarkPath;
}

interface BrandMarkProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/**
 * Brand logo. Both marks are rendered and `globals.css` shows the one that matches
 * `<html data-brand>`, so the server render and first paint already match the brand.
 */
export function BrandMark({ className, ...props }: BrandMarkProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" className={cn(className)} {...props}>
      <path className="brand-mark-x" d={xMarkPath} />
      <path className="brand-mark-check" d={checkMarkPath} />
    </svg>
  );
}
