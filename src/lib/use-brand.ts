import { type Brand, BRAND_EVENT, getBrand } from "@/lib/brand";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener(BRAND_EVENT, onChange);
  return () => window.removeEventListener(BRAND_EVENT, onChange);
}

/** Current brand; server and first client render use "red" until hydration reads the DOM. */
export function useBrand(): Brand {
  return useSyncExternalStore(subscribe, getBrand, () => "red");
}
