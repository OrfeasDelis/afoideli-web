// Every page the site serves at this stage, by its Greek path, for the sitemap (round 17, R-29): Home, the indexes, Contact
// and the credits; each category, tile look and sanitary ware sub-category that holds something, and each space that holds a
// collection; each brand, collection, product and showroom page the content layer serves. An address that only redirects
// (an old demo id, a kitchen composition, the retired kitchen page), a page that would answer Not found (Octo X's sheet
// without its record) and a category page that lists nothing are left out;
// the demo's pages only ever count in the review stage, whose sitemap is empty (lib/indexing.ts).
import { listShowrooms } from "@/lib/content";
import { pathFor } from "@/lib/content/routes";
import { taxonomy } from "@/lib/content/taxonomy";
import { brandPageSlugs } from "./brand-pages";
import { allCollections, cataloguePresence, holds } from "./catalogue-records";
import { collectionPageSlugs } from "./collection-pages";
import { COLLECTION_PAGES_ELSEWHERE, pageHref, sanitarySubHref, spaceHref, tileSubHref, type PageName } from "./nav";
import { isComposition, loadProductPage, productPageSlugs } from "./product-pages";
import { SPACES, spaceCollections } from "./spaces";

/** The pages built from code and other records: Home, the indexes, Contact and the credits. */
const FIXED: readonly PageName[] = ["home", "brands", "collections", "showrooms", "contact", "credits"];

/** The categories' pages that list something, with their sub-categories' that do. */
async function categoryPaths(): Promise<readonly string[]> {
  const presence = await cataloguePresence("el");
  return taxonomy("el").flatMap((category) => {
    const held = presence.get(category.id);
    if (!holds(held)) return [];
    const subs = category.id === "tiles" || category.id === "sanitary" ? category.subs.filter((sub) => holds(held, sub.id)) : [];
    return [`/categories/${category.id}`, ...subs.map((sub) => (category.id === "tiles" ? tileSubHref(sub.id, "el") : sanitarySubHref(sub.id, "el")))];
  });
}

/** The spaces that hold a collection. */
async function spacePaths(): Promise<readonly string[]> {
  const collections = (await allCollections("el")).map(({ view }) => ({ id: view.id, category: view.category, outdoor: view.applications.includes("outdoor") }));
  return SPACES.filter((space) => spaceCollections(space, collections).length > 0).map((space) => spaceHref(space.id, "el"));
}

/** Every page the site serves at this stage, by its Greek path, each once. */
export async function servedPagePaths(): Promise<readonly string[]> {
  const [categories, spaces, brands, collections, products, showrooms] = await Promise.all([
    categoryPaths(),
    spacePaths(),
    brandPageSlugs(),
    collectionPageSlugs(),
    productPageSlugs(),
    listShowrooms("el"),
  ]);
  // A composition only redirects, and Octo X's sheet stands only while its collection record is served.
  const kept = await Promise.all(products.map(async (slug) => ((await isComposition(slug)) || (await loadProductPage(slug, "el")) === null ? null : slug)));
  return [
    ...new Set([
      ...FIXED.map((name) => pageHref(name, "el")),
      ...categories,
      ...spaces,
      ...brands.map((slug) => pathFor("brand", slug, "el")),
      ...collections.filter((slug) => !Object.hasOwn(COLLECTION_PAGES_ELSEWHERE, slug)).map((slug) => pathFor("collection", slug, "el")),
      ...kept.filter((slug): slug is string => slug !== null).map((slug) => pathFor("product", slug, "el")),
      ...showrooms.items.map((room) => pathFor("showroom", room.slug, "el")),
    ]),
  ];
}
