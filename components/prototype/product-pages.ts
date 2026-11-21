// What /products/<slug> serves (round 14, task E): every product record the content layer lists, Octo X and, in the review
// stage, every demo product (demo-catalogue.ts), each through the one product sheet, with no list of record slugs to keep. A
// demo product goes through its adapter (demo-product-view.ts) and shadows a record of the same slug; Octo X is read from
// its collection record and its configurator's data (octo-x-view.ts), and has a page only while that record is served. A kitchen composition is a record with no page of its own: the route leads its
// address to its place on the collection page. Round 17: every page in the language it is asked for.
import { getCollection, getProduct, listProducts, listSlugs, type ProductView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { octoXData } from "./configurator/octo-x-data";
import { demoProduct, demoProductSlugs } from "./demo-catalogue";
import { OCTO_X_SLUG, octoXProductView } from "./octo-x-view";
import { productSlots, type ProductSlots } from "./product-slots";

export interface ProductPageData {
  readonly view: ProductView;
  readonly slots: ProductSlots;
}

/** Every slug the route builds: the demo products, Octo X, then the product records (compositions too, for their redirect), each once. */
export async function productPageSlugs(): Promise<readonly string[]> {
  return [...new Set([...demoProductSlugs(), OCTO_X_SLUG, ...(await listSlugs("product"))])];
}

/** Whether a slug names a kitchen composition, whose place is on its collection page. */
export async function isComposition(slug: string): Promise<boolean> {
  return (await listProducts("el", { category: "kitchens" })).items.some((card) => card.slug === slug);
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
