"use client";
// Whether a media query matches, for the one place the design switches behaviour and not only layout: the menu panel's
// accordions below 1050px (useMedia in the original layouts, design-system/floor-bath/vendor/_ds_nav.js). The server
// and hydration answer false; the panel renders only after a click, so the first client render never disagrees with
// the server's.
import { useSyncExternalStore } from "react";

const supportsMatchMedia = (): boolean => typeof window !== "undefined" && typeof window.matchMedia === "function";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      if (!supportsMatchMedia()) return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => (supportsMatchMedia() ? window.matchMedia(query).matches : false),
    () => false,
  );
}
