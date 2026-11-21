// Είδη υγιεινής (round 11, task 2; round 17, R-11): the sanitary ware collections, each leading to its page, then every
// sanitary product record as a card, grouped by what its type line names it (washbasins, WCs, bidets), on a sub-category's
// page only those filed under it (Λεκάνες – Μπιντέ, Νιπτήρες, Μπανιέρες), with filters only for the values the records
// hold. A washbasin of Itaca leads to Itaca's configurator with that washbasin chosen (ProductListing.tsx).
import type { ReactElement } from "react";
import type { Locale } from "@/lib/content/constants";
import type { SanitarySub } from "./nav";
import { ProductListing } from "./ProductListing";

export async function SanitaryListing({ sub, locale }: { readonly sub?: SanitarySub; readonly locale: Locale }): Promise<ReactElement | null> {
  return ProductListing({ category: "sanitary", ...(sub === undefined ? {} : { sub }), locale });
}
