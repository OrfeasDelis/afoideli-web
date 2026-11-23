// What /products/<slug> serves (round 14, task E): every product record the content layer lists and, in the review stage,
// every demo product (demo-catalogue.ts), each through the one product sheet, with no list of record slugs to keep. A demo
// product goes through its adapter (demo-product-view.ts) and shadows a record of the same slug. Octo X's address is the
// slug of its collection record: the configurator's page until D-09, which put the configurator on the collection page, so
// the route leads the address there while the record is served and it has no sheet of its own. A kitchen composition is a
// record with no page of its own (compositions.ts, the one definition, wave 8): the route leads its address to its place
// on its collection's page. Round 17: every page in the language it is asked for.
import { getProduct, listProducts, listSlugs, type ProductCard, type ProductView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { compositionHref, isCompositionCategory } from "./compositions";
import { OCTO_X_COLLECTION } from "./configurator/octo-x-data";
import { demoProduct, demoProductSlugs } from "./demo-catalogue";
import { categoryIds } from "./nav";

/** Octo X's address segment: its collection record's slug, as the configurator's data names it (wave 8, CN-11). */
export const OCTO_X_SLUG = OCTO_X_COLLECTION;

export interface ProductPageData {
  readonly view: ProductView;
}

/** Every slug the route builds: the demo products, Octo X, then the product records (compositions too, for their redirect), each once. */
export async function productPageSlugs(): Promise<readonly string[]> {
  return [...new Set([...demoProductSlugs(), OCTO_X_SLUG, ...(await listSlugs("product"))])];
}

/** The kitchen compositions the stage serves (compositions.ts): the products, inside a collection, of the categories whose products are compositions. */
async function compositions(): Promise<readonly ProductCard[]> {
  const categories = categoryIds().filter(isCompositionCategory);
  const lists = await Promise.all(categories.map(async (category) => (await listProducts("el", { category })).items));
  return lists.flat().filter((card) => card.collection !== null);
}

/** Whether a slug names a kitchen composition, whose place is on its collection page. */
export async function isComposition(slug: string): Promise<boolean> {
  return (await compositions()).some((card) => card.slug === slug);
}

/** A composition's place on its collection's page in a language, or null when the slug names no composition. */
export async function compositionPlace(slug: string, locale: Locale): Promise<string | null> {
  const card = (await compositions()).find((candidate) => candidate.slug === slug);
  return card?.collection == null ? null : compositionHref(card.collection.slug, card.slug, locale);
}

/** The page of a slug in a language: a demo product through its adapter, else a product record; null for a slug no product has. */
export async function loadProductPage(slug: string, locale: Locale): Promise<ProductPageData | null> {
  const view = demoProduct(slug, locale) ?? (await getProduct(locale, slug));
  return view === null ? null : { view };
}
