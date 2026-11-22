// The catalogue as the listings, the menu, the spaces and the Collections index read it (round 17, R-11): the collection and
// product records the content layer serves at this stage, by the category and sub-category of the taxonomy their record
// names, with the demo's pages added in the review stage (demo-catalogue.ts). A record the publish gate holds back is not
// served, so it is in no list, no count and no menu; a valid record is in every one with no code. Server code: each
// function reads the content layer once per request (React's cache), however many parts of the page ask.
import { cache, createElement, type ReactElement } from "react";
import { ModelCard } from "@/components/ds/ModelCard";
import { unitOf } from "@/components/site/i18n";
import { getCollection, listCollections, listProducts, type CollectionView, type ProductCard } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { countLabel } from "@/components/site/count-label";
import { demoCollections, demoModels } from "./demo-catalogue";
import { siteTranslator } from "./messages";
import { category as taxonomyCategory } from "@/lib/content/taxonomy";
import { categoryIds, collectionPageHref, hasCollectionPage, subCategoryLabel, type SubShown } from "./nav";
import { recordCollectionCard, type CardWords } from "./record-collection-card";
import { sanitarySubOf } from "./sanitary-kinds";

/** The words a listing's cards count with, in the page's language. */
export function cardWords(locale: Locale): CardWords {
  return { collection: siteTranslator(locale, "site.collection"), units: siteTranslator(locale, "site.units") };
}

// ---------------------------------------------------------------- collections

/** A collection as a listing takes it: its view (what facets, counts and spaces read) and its card at its page. */
export interface ListedCollection {
  readonly view: CollectionView;
  readonly card: (eager: boolean) => ReactElement;
}

/** Every served collection record that has a page of the collection template, in the content layer's order, with its card. */
const recordCollections = cache(async (locale: Locale): Promise<readonly ListedCollection[]> => {
  const cards = (await listCollections(locale)).items.filter((card) => hasCollectionPage(card.slug));
  const views = await Promise.all(cards.map((card) => getCollection(locale, card.slug)));
  const words = cardWords(locale);
  return views
    .filter((view): view is CollectionView => view !== null)
    .map((view) => ({ view, card: (eager: boolean) => recordCollectionCard(view, collectionPageHref(view.slug, locale), words, eager) }));
});

/** Every collection the catalogue lists: the demo's that keep a page (review stage only), then the records. */
export const allCollections = cache(async (locale: Locale): Promise<readonly ListedCollection[]> => [...demoCollections(locale), ...(await recordCollections(locale))]);

/** A category's collections, those of one sub-category when it is given. */
export async function categoryCollections(category: string, locale: Locale, sub?: string): Promise<readonly ListedCollection[]> {
  return (await allCollections(locale)).filter(({ view }) => view.category === category && (sub === undefined || view.sub === sub));
}

// ---------------------------------------------------------------- products

/** A product as a listing takes it: what its facets and groups read, and its card. */
export interface ListedProduct {
  readonly id: string;
  readonly name: string;
  readonly brand: { readonly slug: string; readonly name: string };
  readonly collection: { readonly slug: string; readonly name: string } | null;
  /** Its type line, as the record writes it in the page's language. */
  readonly type: string;
  /** The finishes its record documents, by name in the page's language. */
  readonly finishes: readonly string[];
  /** The taxonomy sub-category it is filed under, or null. */
  readonly sub: string | null;
  /** Its card; `href` leads it elsewhere than its page (a washbasin to the configurator with it chosen). */
  readonly card: (href?: string) => ReactElement;
}

/** The sub-category a product is filed under: a sanitary product by what its type line names it (sanitary-kinds.ts). */
function productSub(category: string, type: string): string | null {
  return category === "sanitary" ? sanitarySubOf(type) : null;
}

/**
 * A record product's card at `href`: the brand and collection, the name as the maker writes it, the type, and how many finishes
 * it documents. Exported for the search's results page (wave 8, BR-02), which draws a product as the listings do.
 */
export function recordProductCard(card: ProductCard, locale: Locale, href: string): ReactElement {
  const finishes = card.finishes?.length ?? 0;
  const facts = finishes === 0 ? undefined : [countLabel(finishes, unitOf(siteTranslator(locale, "site.units"), "finishes"))];
  return createElement(ModelCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    collection: card.collection?.name,
    name: card.name,
    href,
    type: card.type,
    facts,
    image: card.image,
    imageMode: card.imageMode,
  });
}

/**
 * A category's served product records, each with its documented finishes, as a listing takes them: the records alone, as a
 * record's own page lists them (a brand page, round 17, wave 8: RD-06, CN-07), without the demo's samples.
 */
export const recordProducts = cache(async (category: string, locale: Locale): Promise<readonly ListedProduct[]> =>
  (await listProducts(locale, { category, finishes: true })).items.map((card) => ({
    id: card.id,
    name: card.name,
    brand: { slug: card.brand.slug, name: card.brand.name },
    collection: card.collection === null ? null : { slug: card.collection.slug, name: card.collection.name },
    type: card.type,
    finishes: (card.finishes ?? []).map((finish) => finish.name),
    sub: productSub(category, card.type),
    card: (href?: string) => recordProductCard(card, locale, href ?? card.href),
  })),
);

/** A category's products: its records, then the demo's models of it (review stage only). */
export const categoryProducts = cache(async (category: string, locale: Locale): Promise<readonly ListedProduct[]> => [
  ...(await recordProducts(category, locale)),
  ...demoModels(category, locale).map((model) => ({
    id: model.id,
    name: model.name,
    brand: model.brand,
    collection: null,
    type: model.type,
    finishes: [],
    sub: productSub(category, model.type),
    card: () => model.card,
  })),
]);

// ---------------------------------------------------------------- presence

/** What the catalogue holds in a category at this stage: its collections, its products, and each sub-category's count. */
export interface CategoryPresence {
  readonly id: string;
  readonly collections: number;
  readonly products: number;
  /** Collections and products by the sub-category they are filed under; a sub-category with none is absent. */
  readonly subs: ReadonlyMap<string, number>;
}

/** Whether a category or a sub-category holds anything the site lists. */
export function holds(presence: CategoryPresence | undefined, sub?: string): boolean {
  if (presence === undefined) return false;
  return sub === undefined ? presence.collections + presence.products > 0 : (presence.subs.get(sub) ?? 0) > 0;
}

/** Every category of the taxonomy with what it holds, read from the records (and the demo, in review). */
export const cataloguePresence = cache(async (locale: Locale): Promise<ReadonlyMap<string, CategoryPresence>> => {
  const collections = await allCollections(locale);
  const entries = await Promise.all(
    categoryIds().map(async (id): Promise<CategoryPresence> => {
      const own = collections.filter(({ view }) => view.category === id);
      const products = await categoryProducts(id, locale);
      const subs = new Map<string, number>();
      for (const sub of [...own.map(({ view }) => view.sub), ...products.map((product) => product.sub)]) if (sub !== null) subs.set(sub, (subs.get(sub) ?? 0) + 1);
      return { id, collections: own.length, products: products.length, subs };
    }),
  );
  return new Map(entries.map((entry) => [entry.id, entry]));
});

/**
 * Which sub-categories hold something (round 17, D-07): the menu panel, the footer and the listings' tabs show those alone,
 * and a sub-category's page is served only while it does. A sub-category appears with its first record.
 */
export const subShown = cache(async (locale: Locale): Promise<SubShown> => {
  const presence = await cataloguePresence(locale);
  return (category, sub) => holds(presence.get(category), sub);
});

/** Whether a category of the list holds something the site lists. */
export async function categoryHolds(id: string, locale: Locale): Promise<boolean> {
  return holds((await cataloguePresence(locale)).get(id));
}

// ---------------------------------------------------------------- places

/** The taxonomy's words a collection is filed under, in the page's language: its category's label, then its sub-category's. */
function placeWords(view: CollectionView, locale: Locale): readonly string[] {
  if (view.category === null) return [];
  const sub = view.sub === null ? undefined : subCategoryLabel(view.category, view.sub, locale);
  return [taxonomyCategory(view.category, locale)?.label, sub].filter((word): word is string => word !== undefined);
}

/**
 * Each listed collection's place, by its page's address (round 17, wave 6): the words the menu files it under, so that the
 * search finds Matheria by «Φυσικό terrazzo» and a tile that imitates terrazzo by «Όψη terrazzo».
 */
export const collectionPlaces = cache(async (locale: Locale): Promise<ReadonlyMap<string, readonly string[]>> =>
  new Map((await allCollections(locale)).map(({ view }) => [collectionPageHref(view.slug, locale), placeWords(view, locale)])),
);
