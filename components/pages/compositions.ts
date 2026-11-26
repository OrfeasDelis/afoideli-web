// A kitchen composition, in one definition: a product of a category whose family shows its products as compositions
// (FAMILIES in components/templates/collection/model.ts: the kitchens, made to measure), inside a collection. It has no
// page of its own: its collection's page shows it, at an anchor its photograph carries, named by its slug. The product
// route, the /kitchens/ addresses (which only redirect) and the brand pages read this rule alone, so a new kitchen
// collection needs no code.
import { familyOf } from "@/components/templates/collection/model";
import type { Locale } from "@/lib/content/constants";
import { collectionPageHref } from "./nav";

/** Whether the products of this category are compositions. */
export function isCompositionCategory(category: string | null | undefined): boolean {
  return familyOf(category ?? null).products === "compositions";
}

/** A composition's place on its collection's page, in the page's language. */
export function compositionHref(collection: string, slug: string, locale: Locale): string {
  return `${collectionPageHref(collection, locale)}#${slug}`;
}
