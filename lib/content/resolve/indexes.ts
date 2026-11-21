// The site-wide indexes: the search index (brands, collections and products, SITE_PLAN.md 2.11) and the route list the
// sitemap reads. Both hold only what the stage serves; the design-system preview route is never a content route.
import { PAGE_KEYS, ROUTED_TYPES } from "../constants.ts";
import type { RoutedType } from "../constants.ts";
import { alternatesFor, pagePath, pathFor } from "../routes.ts";
import type { RouteEntry, SearchEntry } from "../views.ts";
import { brandCard, collectionCard, collectionsOf, productCard, productsOf } from "./cards.ts";
import { LIST_SEPARATOR } from "./common.ts";
import { recommended } from "./context.ts";
import type { Catalog, Context } from "./context.ts";

export function searchIndex(ctx: Context): SearchEntry[] {
  const brands = [...ctx.catalog.brand.values()].sort(recommended(ctx, (item) => item.name)).map((brand): SearchEntry => {
    const card = brandCard(ctx, brand);
    return { kind: "brand", name: card.name, meta: card.summary, href: card.href, image: card.image?.src ?? null, extra: "" };
  });
  const collections = collectionsOf(ctx, () => true).map((collection): SearchEntry => {
    const card = collectionCard(ctx, collection);
    return { kind: "collection", name: card.name, meta: card.brand.name, href: card.href, image: card.image?.src ?? null, extra: card.summary };
  });
  const products = productsOf(ctx, () => true).map((product): SearchEntry => {
    const card = productCard(ctx, product);
    return {
      kind: "product",
      name: card.name,
      meta: [card.brand.name, card.type].join(LIST_SEPARATOR),
      href: card.href,
      image: card.image?.src ?? null,
      extra: [card.collection?.name, product.summary?.[ctx.locale]].filter((part) => part !== undefined).join(" "),
    };
  });
  return [...brands, ...collections, ...products];
}

export function slugsOf(catalog: Catalog, type: RoutedType): string[] {
  return [...catalog[type].values()].map((item) => item.slug).sort();
}

/** Whether a page record makes a page: the Privacy page only once it holds a section of the owner's notice. */
function makesPage(catalog: Catalog, key: (typeof PAGE_KEYS)[number]): boolean {
  const page = catalog.pages.get(key);
  return page !== undefined && (page.key !== "privacy" || page.sections.length > 0);
}

export function routeList(catalog: Catalog): RouteEntry[] {
  const pages = PAGE_KEYS.filter((key) => makesPage(catalog, key)).map(
    (key): RouteEntry => ({ type: "page", key, alternates: alternatesFor(pagePath(key, "el")) }),
  );
  const records = ROUTED_TYPES.flatMap((type) =>
    slugsOf(catalog, type).map((slug): RouteEntry => ({ type, key: slug, alternates: alternatesFor(pathFor(type, slug, "el")) })),
  );
  return [...pages, ...records];
}
