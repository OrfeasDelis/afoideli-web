"use client";
// Whether the visitor asks for reduced motion (prefers-reduced-motion), read from the browser through
// useSyncExternalStore so that it follows a change of the setting. The server and hydration say no; the browser's answer
// applies once the page has loaded. The Home opener and the brand band both start moving only when this is false.
import { useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribe(listener: () => void): () => void {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

const read = (): boolean => window.matchMedia(REDUCED).matches;

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
