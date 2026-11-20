// What /collections/<slug> serves (round 13, task B): every collection record the content layer serves at this stage and,
// in the review stage, every demo collection (demo-catalogue.ts), each through the one collection template, with no list
// of slugs to keep. A record whose one
// canonical page stands elsewhere (nav.ts, COLLECTION_PAGES_ELSEWHERE) is listed too, so that its address answers with a
// permanent redirect there; any other slug is Not found. Round 17: every page in the language it is asked for, records
// read in that language and redirects leading to the page in the same language.
import { similarCollections } from "@/components/floor-bath/collection/shared/model";
import { getCollection, listSlugs, type CollectionView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { collectionSlots, type CollectionSlots } from "./collection-slots";
import { demoCollection, demoCollectionSlugs } from "./demo-catalogue";
import { COLLECTION_PAGES_ELSEWHERE } from "./nav";

export { collectionElsewhere } from "./nav";

export interface CollectionPageData {
  readonly view: CollectionView;
  readonly openIssues: readonly string[];
  readonly slots: CollectionSlots;
}

/**
 * Every slug the route builds: the demo collections, then the served collection records, then the addresses whose page
 * stands elsewhere (their redirect is built too, since the route builds no other slug), each once.
 */
export async function collectionPageSlugs(): Promise<readonly string[]> {
  return [...new Set([...demoCollectionSlugs(), ...(await listSlugs("collection")), ...Object.keys(COLLECTION_PAGES_ELSEWHERE)])];
}

/** Whether a slug's page stands elsewhere: an own entry only, never a name every object has (toString, constructor). */
const standsElsewhere = (slug: string): boolean => Object.hasOwn(COLLECTION_PAGES_ELSEWHERE, slug);

/** The page of a slug in a language: a demo collection through its adapter, else a served record; null for any other slug. */
export async function loadCollectionPage(slug: string, locale: Locale): Promise<CollectionPageData | null> {
  const demoPage = demoCollection(slug, locale);
  if (demoPage !== null) return { ...demoPage, slots: collectionSlots(slug, locale) };
  const view = await getCollection(locale, slug);
  return view === null ? null : { view, openIssues: [], slots: collectionSlots(slug, locale) };
}

/** Every collection the template serves a page for, as its view, in the route's order; none whose page stands elsewhere. */
async function servedCollectionViews(locale: Locale): Promise<readonly CollectionView[]> {
  const slugs = (await collectionPageSlugs()).filter((slug) => !standsElsewhere(slug));
  const views = await Promise.all(slugs.map(async (slug) => demoCollection(slug, locale)?.view ?? (await getCollection(locale, slug))));
  return views.filter((view): view is CollectionView => view !== null);
}

/**
 * The other collections a collection's page offers (round 15: the tile layout's «Παρόμοιες συλλογές»): up to four of its
 * category, those of its sub-category first, read from the records so that a new record joins them with no code.
 */
export async function loadSimilarCollections(view: CollectionView, locale: Locale): Promise<readonly CollectionView[]> {
  return similarCollections(view, await servedCollectionViews(locale));
}
