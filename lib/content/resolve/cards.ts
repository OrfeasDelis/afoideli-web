// The cards: a record one level deep, as listings and other records' pages show it. A card is a name, one specific
// line and two or three facts, with its own href; its texts are drawn as common.ts draws them, each figure joined to its
// unit.
import { joinUnits } from "../../format.ts";
import { pathFor } from "../routes.ts";
import type { Brand, Collection, Product } from "../schemas/index.ts";
import type { BrandCard, CardFinishView, CollectionCard, List, ProductCard } from "../views.ts";
import { imageView, localized, optionView, pictureAddress, text, texts } from "./common.ts";
import { recommended, refView } from "./context.ts";
import type { Context } from "./context.ts";
import { ownFinishes } from "./finishes.ts";

export function brandCard(ctx: Context, brand: Brand): BrandCard {
  return {
    id: brand.id,
    slug: brand.slug,
    name: joinUnits(brand.name),
    summary: localized(ctx, brand.summary),
    href: pathFor("brand", brand.slug, ctx.locale),
    image: brand.media?.card ? imageView(ctx, brand.media.card) : null,
  };
}

export function collectionCard(ctx: Context, collection: Collection): CollectionCard {
  return {
    id: collection.id,
    slug: collection.slug,
    name: joinUnits(collection.name),
    brand: refView(ctx, "brand", collection.brand),
    summary: localized(ctx, collection.summary),
    facts: texts(ctx, collection.facts),
    colours: collection.colours.map((colour) => optionView(ctx, colour)),
    applications: [...collection.applications],
    image: imageView(ctx, collection.media.card),
    href: pathFor("collection", collection.slug, ctx.locale),
  };
}

export function productCard(ctx: Context, product: Product): ProductCard {
  return {
    id: product.id,
    slug: product.slug,
    name: joinUnits(product.name),
    brand: refView(ctx, "brand", product.brand),
    collection: product.collection === null ? null : refView(ctx, "collection", product.collection),
    type: localized(ctx, product.type),
    summary: product.summary === null ? "" : localized(ctx, product.summary),
    ...(product.use === undefined ? {} : { uses: [...product.use] }),
    // The facts its record gives to tell it from its collection's other products, for the card's facts line.
    ...(product.cardFacts === undefined ? {} : { facts: texts(ctx, product.cardFacts) }),
    image: imageView(ctx, product.media.card),
    imageMode: product.imageMode,
    href: pathFor("product", product.slug, ctx.locale),
  };
}

/**
 * The finishes a product's own record documents, in its order, each with the manufacturer's material image or null:
 * its own finishes, never an article sold separately that it takes (a handle, a rosette: finishes.ts).
 */
function documentedFinishes(ctx: Context, product: Product): readonly CardFinishView[] {
  return ownFinishes(product)
    .filter((finish) => finish.status === "documented")
    .map((finish) => ({ name: text(ctx, finish.name), swatch: finish.swatch === null ? null : pictureAddress(ctx, finish.swatch) }));
}

/**
 * A product's card as its collection's page lists it (the fittings layout's cells): the card, with the finishes its
 * record documents when it documents any. A list asks for it with `finishes: true` (ListQuery); every other card (brand
 * pages, related products) is productCard's.
 */
export function collectionProductCard(ctx: Context, product: Product): ProductCard {
  const card = productCard(ctx, product);
  const finishes = documentedFinishes(ctx, product);
  return finishes.length === 0 ? card : { ...card, finishes };
}

export function listOf<T>(items: readonly T[]): List<T> {
  return { items, total: items.length };
}

/** The served collections of a brand, as cards in recommended order. */
export function collectionsOf(ctx: Context, keep: (collection: Collection) => boolean): Collection[] {
  return [...ctx.catalog.collection.values()].filter(keep).sort(recommended(ctx, (item) => item.name));
}

/** The served products matching `keep`, in recommended order. */
export function productsOf(ctx: Context, keep: (product: Product) => boolean): Product[] {
  return [...ctx.catalog.product.values()].filter(keep).sort(recommended(ctx, (item) => item.name));
}

/** The served products of one collection, in recommended order: its own group, never a pass over every product. */
export function productsIn(ctx: Context, collection: string): Product[] {
  return [...(ctx.catalog.productsByCollection.get(collection) ?? [])].sort(recommended(ctx, (item) => item.name));
}
