/**
 * Brand palette switch. "red" (default) is the coral identity with the X mark;
 * "green" swaps every brand token, the mark, and the favicon to a check.
 * The choice is stored on `<html data-brand>`, applied before first paint by
 * `brandInitScript`, and persisted in localStorage. It is independent of light/dark.
 */

export type Brand = "red" | "green";

export const BRAND_STORAGE_KEY = "streak-brand";
export const BRAND_EVENT = "brand-change";
export const BRAND_ICON_ID = "brand-icon";

/** Fixed swatches (light-theme brand values) so the toggle can preview either brand in any mode. */
export const BRAND_SWATCH = {
  red: "oklch(54% 0.165 29)",
  green: "oklch(48% 0.13 152)",
} satisfies Record<Brand, string>;

const BRAND_ICON_HREF = {
  red: "/brand-x.svg",
  green: "/brand-check.svg",
} satisfies Record<Brand, string>;

/** Inline script for `<head>` (after the favicon link): sets `data-brand` and the favicon before paint. */
export const brandInitScript = `(function(){try{var b=localStorage.getItem("${BRAND_STORAGE_KEY}")==="green"?"green":"red";if(b==="green"){document.documentElement.dataset.brand="green";document.getElementById("${BRAND_ICON_ID}").setAttribute("href","${BRAND_ICON_HREF.green}");}}catch(e){}})();`;

export function getBrand(): Brand {
  return document.documentElement.dataset.brand === "green" ? "green" : "red";
}

export function setBrand(brand: Brand) {
  document.documentElement.dataset.brand = brand;
  document.getElementById(BRAND_ICON_ID)?.setAttribute("href", BRAND_ICON_HREF[brand]);
  try {
    localStorage.setItem(BRAND_STORAGE_KEY, brand);
  } catch {
    // Storage can be unavailable (private mode); the switch still applies for this page.
  }
  window.dispatchEvent(new Event(BRAND_EVENT));
}
