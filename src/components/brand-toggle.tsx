"use client";

import { checkMarkPath, xMarkPath } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { BRAND_SWATCH, setBrand, type Brand } from "@/lib/brand";
import { useBrand } from "@/lib/use-brand";
import { useTranslations } from "next-intl";

/** Switches the brand palette. The icon previews the logo you would switch to. */
export function BrandToggle() {
  const t = useTranslations("nav");
  const brand = useBrand();
  const next: Brand = brand === "red" ? "green" : "red";
  const label = t(next === "green" ? "switchToGreen" : "switchToRed");

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setBrand(next)}
      className="h-9 w-9"
      aria-label={label}
      title={label}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 15 15"
        className="h-4 w-4"
        style={{ fill: BRAND_SWATCH[next] }}
        aria-hidden="true"
      >
        <path d={brand === "red" ? checkMarkPath : xMarkPath} />
      </svg>
    </Button>
  );
}
