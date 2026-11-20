// Where a record page's back link leads while the brand and collection templates (SITE_PLAN.md step 6) do not exist: the
// prototype's category page for the record's brand, so the link never leads to Not found. The view's own link (to the
// collection, or to the brand) is the right one once those templates are built, and this is then no longer passed.
// Round 17: in the page's language. It reads no message: the product sheet's model, which a client component imports,
// reaches it, and the message files stay on the server.
import type { Locale } from "@/lib/content/constants";
import { categoryHref, categoryLabel } from "./nav";

/** The category page each installed brand's products belong to (content/taxonomy/categories.json). */
const CATEGORY_BY_BRAND: Readonly<Record<string, string>> = {
  zucchetti: "taps",
  fantini: "taps",
  scavolini: "kitchens",
  "ceramica-cielo": "sanitary",
};

export interface RecordBack {
  readonly href: string;
  readonly label: string;
}

/** The category page to go back to from a record of this brand, in the page's language; null for a brand none is named for. */
export function recordBack(brandSlug: string, locale: Locale): RecordBack | null {
  const category = Object.hasOwn(CATEGORY_BY_BRAND, brandSlug) ? CATEGORY_BY_BRAND[brandSlug] : undefined;
  return category === undefined ? null : { href: categoryHref(category, locale), label: categoryLabel(category, locale) };
}
