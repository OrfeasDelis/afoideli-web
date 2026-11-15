// What /products/<slug> serves (round 14, task E): every demo product, Octo X and every product record the content layer
// lists, each through the one product sheet, with no list of record slugs to keep. A demo product goes through its adapter
// (demo-product-view.ts) and shadows a record of the same slug; Octo X is read from its collection record and its
// configurator's data (octo-x-view.ts). A kitchen composition is a record with no page of its own: the route leads its
// address to its place on the collection page. The prototype is Greek only (the (site) layout answers Not found under /en),
// so records are read in Greek.
import { getCollection, getProduct, listProducts, listSlugs, type ProductView } from "@/lib/content";
import { octoXData } from "./configurator/octo-x-data";
import { DEMO_PRODUCT_SLUGS, demoProductPage } from "./demo-product-view";
import { OCTO_X_SLUG, octoXProductView } from "./octo-x-view";
import { productSlots, type ProductSlots } from "./product-slots";

const LANG = "el";

export interface ProductPageData {
  readonly view: ProductView;
  readonly slots: ProductSlots;
}

/** Every slug the route builds: the demo products, Octo X, then the product records (compositions too, for their redirect), each once. */
export async function productPageSlugs(): Promise<readonly string[]> {
  return [...new Set([...DEMO_PRODUCT_SLUGS, OCTO_X_SLUG, ...(await listSlugs("product"))])];
}

/** Whether a slug names a kitchen composition, whose place is on its collection page. */
export async function isComposition(slug: string): Promise<boolean> {
  return (await listProducts(LANG, { category: "kitchens" })).items.some((card) => card.slug === slug);
}

async function viewOf(slug: string): Promise<ProductView | null> {
  const demoView = demoProductPage(slug);
  if (demoView !== null) return demoView;
  if (slug === OCTO_X_SLUG) return octoXProductView(await getCollection(LANG, slug), octoXData());
  return getProduct(LANG, slug);
}

/** The page of a slug: its view and its slots; null for a slug no product has. */
export async function loadProductPage(slug: string): Promise<ProductPageData | null> {
  const view = await viewOf(slug);
  return view === null ? null : { view, slots: productSlots(slug) };
}
