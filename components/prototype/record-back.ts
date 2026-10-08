// Where a record page's back link leads while the brand and collection templates (SITE_PLAN.md step 6) do not exist: the
// prototype's category page for the record's brand, so the link never leads to Not found. The view's own link (to the
// collection, or to the brand) is the right one once those templates are built, and this is then no longer passed.
import { categoryHref, categoryLabel, HREF } from "./nav";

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

/** The prototype page to go back to from a record of this brand: its category page, else the shared «not yet» page. */
export function recordBack(brandSlug: string): RecordBack {
  const category = CATEGORY_BY_BRAND[brandSlug];
  return category === undefined ? { href: HREF.soon, label: "Προϊόντα" } : { href: categoryHref(category), label: categoryLabel(category) };
}
