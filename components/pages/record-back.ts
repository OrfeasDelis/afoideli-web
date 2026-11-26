// Where a record page's trail leads back through: the category page of the category its record names (round 17, R-11: read
// from the record and the taxonomy, no longer from a list of brands in code), in the page's language. A record that names
// no category, or one the taxonomy lacks, has none, and the page keeps its own way back (its collection, or its brand).
import type { Locale } from "@/lib/content/constants";
import { categoryHref, categoryLabel, isCategory } from "./nav";

export interface RecordBack {
  readonly href: string;
  readonly label: string;
}

/** The category page to go back to from a record of this category, in the page's language; null for none. */
export function recordBack(category: string | null | undefined, locale: Locale): RecordBack | null {
  return category === null || category === undefined || !isCategory(category) ? null : { href: categoryHref(category, locale), label: categoryLabel(category, locale) };
}
