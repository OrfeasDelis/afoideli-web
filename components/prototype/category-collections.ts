// The collection records of a category, as cards (round 18): every category page reads its collections here, from the
// content layer, so a record an importer or the agent API writes joins its category's page with no code. Before, only
// Πλακάκια read the records; Μπαταρίες, Είδη υγιεινής and Κουζίνες named theirs by slug. A listing may still draw one
// collection's card itself (Octo X counts the catalogue's products, Itaca its own) and say which collection leads the row.
import { createElement, Fragment, type ReactElement } from "react";
import { getCollection, listCollections, type CollectionView } from "@/lib/content";
import { collectionPageHref, hasCollectionPage } from "./nav";
import { recordCollectionCard } from "./record-collection-card";

/** How many cards of a row are fetched eagerly: the first row of the grid. */
const EAGER_CARDS = 3;

/** A card a listing draws itself for one collection. */
export type CollectionCardMaker = (record: CollectionView, eager: boolean) => ReactElement;

export interface CategoryCollectionsOptions {
  /** The collections that lead the row, in this order; the others follow in the content layer's recommended order. */
  readonly lead?: readonly string[];
  /** The listing's own cards, by the collection's slug; every other record takes the record's card at its page's address. */
  readonly cards?: Readonly<Record<string, CollectionCardMaker>>;
}

const recordCard: CollectionCardMaker = (record, eager) => recordCollectionCard(record, collectionPageHref(record.slug), eager);

/** The cards of the served collection records of a category that have a page of the collection template; none when no record names it. */
export async function categoryCollectionCards(category: string, options: CategoryCollectionsOptions = {}): Promise<readonly ReactElement[]> {
  const slugs = (await listCollections("el", { category })).items.map((card) => card.slug).filter(hasCollectionPage);
  const lead = (options.lead ?? []).filter((slug) => slugs.includes(slug));
  const ordered = [...lead, ...slugs.filter((slug) => !lead.includes(slug))];
  const views = await Promise.all(ordered.map((slug) => getCollection("el", slug)));
  return views
    .filter((view): view is CollectionView => view !== null)
    .map((view, index) => createElement(Fragment, { key: view.id }, (options.cards?.[view.slug] ?? recordCard)(view, index < EAGER_CARDS)));
}
