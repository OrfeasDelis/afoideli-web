// Μπαταρίες (round 11, task 2; round 17, R-11): the tap collections, each leading to its page, then every tap product record
// as a card, grouped by its use, with filters only for the values the records hold; read from the records, so a new
// collection or product joins the page with no code and one the publish gate holds back is not on it (ProductListing.tsx).
import type { ReactElement } from "react";
import type { Locale } from "@/lib/content/constants";
import { ProductListing } from "./ProductListing";

export async function TapsListing({ locale }: { readonly locale: Locale }): Promise<ReactElement | null> {
  return ProductListing({ category: "taps", locale });
}
