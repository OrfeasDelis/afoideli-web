// What /collections/<slug> serves: every collection record the content layer serves at this stage, each through the one
// collection template, with no list of slugs to keep; any other slug is Not found. Old addresses, those of the demo's
// collections among them, are redirected by content/site/redirects.json before any route. Every page is in the
// language it is asked for, its records read in that language.
import { similarCollections } from "@/components/templates/collection/shared/model";
import { getCollection, listSlugs, type CollectionView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { collectionSlots, type CollectionSlots } from "./collection-slots";

export interface CollectionPageData {
  readonly view: CollectionView;
  readonly openIssues: readonly string[];
  readonly slots: CollectionSlots;
}

/** Every slug the route builds: the served collection records'. */
export async function collectionPageSlugs(): Promise<readonly string[]> {
  return listSlugs("collection");
}

/** The page of a slug in a language: a served record's; null for any other slug. */
export async function loadCollectionPage(slug: string, locale: Locale): Promise<CollectionPageData | null> {
  const view = await getCollection(locale, slug);
  return view === null ? null : { view, openIssues: [], slots: collectionSlots(slug, locale) };
}

/** Every collection the template serves a page for, as its view, in the route's order. */
async function servedCollectionViews(locale: Locale): Promise<readonly CollectionView[]> {
  const slugs = await collectionPageSlugs();
  const views = await Promise.all(slugs.map((slug) => getCollection(locale, slug)));
  return views.filter((view): view is CollectionView => view !== null);
}

/**
 * The other collections a collection's page offers («Παρόμοιες συλλογές»): up to four of its category, those of its
 * sub-category first, read from the records so that a new record joins them with no code.
 */
export async function loadSimilarCollections(view: CollectionView, locale: Locale): Promise<readonly CollectionView[]> {
  return similarCollections(view, await servedCollectionViews(locale));
}
