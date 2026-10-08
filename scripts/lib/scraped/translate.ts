// Small pure helpers of the scraped-record importer: Greek wording from a table, units and decimals, picture sizes.
import type { Table } from "./types.ts";

export const NBSP = " ";
const UNIT_AFTER_NUMBER = /(\d) (cm|mm|l\/min|bar)\b/g;

/** The Greek for a printed English string: the table's exact entry, else the first pattern that matches. Stops, naming it, when neither does. */
export function translate(table: Table, english: string, what: string): string {
  const exact = table.exact[english];
  if (exact !== undefined) return exact;
  for (const [pattern, write] of table.patterns ?? []) {
    const match = pattern.exec(english);
    if (match) return write(match);
  }
  throw new Error(`Import: no Greek for ${what} "${english}"; add it to the supplier's wording`);
}

/** A non-breaking space between a number and its unit, nowhere else. */
export function nbsp(text: string): string {
  return text.replace(UNIT_AFTER_NUMBER, `$1${NBSP}$2`);
}

/** The decimal comma Greek uses, for a number the supplier prints with a point. */
export function decimalComma(value: string): string {
  return value.replace(/^(\d+)\.(\d+)$/, "$1,$2");
}

export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** A picture scaled to fit a box on its longest side, never enlarged: the size sharp writes with fit "inside". */
export function fitInside(width: number, height: number, max: number): { readonly width: number; readonly height: number } {
  if (width <= max && height <= max) return { width, height };
  const scale = max / Math.max(width, height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** The product records of a collection that a rerun no longer produces: those of its prefix that are not in `kept`. */
export function staleSlugs(existing: readonly string[], collectionSlug: string, kept: readonly string[]): string[] {
  const keep = new Set(kept);
  return existing.filter((slug) => slug.startsWith(`${collectionSlug}-`) && !keep.has(slug)).sort();
}
