// What /products/<slug> serves (round 14, task E): every product record the content layer lists, Octo X and, in the review
// stage, every demo product (demo-catalogue.ts), each through the one product sheet, with no list of record slugs to keep. A
// demo product goes through its adapter (demo-product-view.ts) and shadows a record of the same slug; Octo X is read from
// its collection record and its configurator's data (octo-x-view.ts), and has a page only while that record is served. A
// kitchen composition is a record with no page of its own (compositions.ts, the one definition, wave 8): the route leads its
// address to its place on its collection's page. Round 17: every page in the language it is asked for.
import { getCollection, getProduct, listProducts, listSlugs, type ProductCard, type ProductView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { compositionHref, isCompositionCategory } from "./compositions";
import { octoXData } from "./configurator/octo-x-data";
import { demoProduct, demoProductSlugs } from "./demo-catalogue";
import { OCTO_X_SLUG, octoXProductView } from "./octo-x-view";
import { categoryIds } from "./nav";
import { productSlots, type ProductSlots } from "./product-slots";

export interface ProductPageData {
  readonly view: ProductView;
  readonly slots: ProductSlots;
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

async function viewOf(slug: string, locale: Locale): Promise<ProductView | null> {
  const demoView = demoProduct(slug, locale);
  if (demoView !== null) return demoView;
  if (slug === OCTO_X_SLUG) {
    const record = await getCollection(locale, slug);
    return record === null ? null : octoXProductView(record, octoXData(locale), locale);
  }
  return getProduct(locale, slug);
}

/** The page of a slug in a language: its view and its slots; null for a slug no product has. */
export async function loadProductPage(slug: string, locale: Locale): Promise<ProductPageData | null> {
  const view = await viewOf(slug, locale);
  return view === null ? null : { view, slots: productSlots(slug, locale) };
}
