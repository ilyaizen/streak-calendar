import { cn } from "@/lib/utils";
import type { Brand } from "@/lib/brand";

/** Red brand mark: the X. Filled single path on a 15x15 grid. */
export const xMarkPath =
  "M14.12 9.87a3.024 3.024 0 0 1 0 4.26c-.6.57-1.35.87-2.13.87s-1.53-.3-2.13-.87l-2.37-2.37-2.37 2.37c-.6.57-1.35.87-2.13.87s-1.53-.3-2.13-.87a3.024 3.024 0 0 1 0-4.26L3.23 7.5.88 5.13C-.29 3.97-.29 2.05.88.88a3.012 3.012 0 0 1 4.25 0L7.5 3.25 9.87.88a3.024 3.024 0 0 1 4.26 0 3.024 3.024 0 0 1 0 4.26l-2.37 2.37 2.37 2.37Z";

/** Green brand mark: a check with the same 2.6-unit stroke weight and round caps, outlined as one fill. */
export const checkMarkPath =
  "M0.98 8.82L6 13.83L14.11 3.92A1.3 1.3 0 0 0 12.09 2.28L5.8 9.97L2.82 6.98A1.3 1.3 0 0 0 0.98 8.82Z";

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
