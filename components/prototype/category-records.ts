// The collection records of a category as the listings draw their cards (round 17): a category page lists a new record
// with no code. A listing that draws some records its own way (Itaca, Octo X, Nostromo) names them, to leave them out.
// In the page's language: the records' own text in it, each card at its page in it, its counts in the messages' words.
import type { ReactElement } from "react";
import { getCollection, listCollections, type CollectionView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { siteTranslator } from "./messages";
import { collectionPageHref, hasCollectionPage } from "./nav";
import { recordCollectionCard, type CardWords } from "./record-collection-card";

/** The served collection records of a category that have a page, in the content layer's order, but those named. */
export async function categoryRecordViews(category: string, locale: Locale, except: readonly string[] = []): Promise<readonly CollectionView[]> {
  const cards = (await listCollections(locale, { category })).items.filter((card) => !except.includes(card.slug));
  const views = await Promise.all(cards.map((card) => getCollection(locale, card.slug)));
  return views.filter((view): view is CollectionView => view !== null && hasCollectionPage(view.slug));
}

/** Their cards, each at its page; the first three of the grid (counted from `from`) load their photographs eagerly. */
export async function categoryRecordCards(category: string, locale: Locale, except: readonly string[] = [], from = 0): Promise<readonly ReactElement[]> {
  const words: CardWords = { collection: siteTranslator(locale, "site.collection"), units: siteTranslator(locale, "site.units") };
  return (await categoryRecordViews(category, locale, except)).map((view, index) => recordCollectionCard(view, collectionPageHref(view.slug, locale), words, from + index < 3));
}
