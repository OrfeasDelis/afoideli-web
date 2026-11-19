// What /collections/<slug> serves (round 13, task B): every collection record the content layer serves at this stage and
// every demo collection, each through the one collection template, with no list of slugs to keep. A record whose one
// canonical page stands elsewhere (nav.ts, COLLECTION_PAGES_ELSEWHERE) is listed too, so that its address answers with a
// permanent redirect there; any other slug is Not found. The prototype is Greek only (the (site) layout answers Not found
// under /en), so records are read in Greek and the redirect targets are the Greek addresses.
import { similarCollections } from "@/components/floor-bath/collection/shared/model";
import { getCollection, listSlugs, type CollectionView } from "@/lib/content";
import { collectionSlots, type CollectionSlots } from "./collection-slots";
import { DEMO_COLLECTION_IDS, demoCollectionPage } from "./demo-collection-view";
import { COLLECTION_PAGES_ELSEWHERE } from "./nav";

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
  return [...new Set([...DEMO_COLLECTION_IDS, ...(await listSlugs("collection")), ...Object.keys(COLLECTION_PAGES_ELSEWHERE)])];
}

/**
 * Where a slug's page stands when it is not the collection template, or undefined. Own entries only: the slug comes from
 * the address, and a name every object has (toString, constructor) is no entry. Next.js no longer stops an unlisted slug
 * before the page since every page is rendered for its request (app/[locale]/layout.tsx).
 */
export function collectionElsewhere(slug: string): string | undefined {
  return Object.hasOwn(COLLECTION_PAGES_ELSEWHERE, slug) ? COLLECTION_PAGES_ELSEWHERE[slug] : undefined;
}

/** The page of a slug: a demo collection through its adapter, else a served record; null for any other slug. */
export async function loadCollectionPage(slug: string): Promise<CollectionPageData | null> {
  const demoPage = demoCollectionPage(slug);
  if (demoPage !== null) return { ...demoPage, slots: collectionSlots(slug) };
  const view = await getCollection("el", slug);
  return view === null ? null : { view, openIssues: [], slots: collectionSlots(slug) };
}

/** Every collection the template serves a page for, as its view, in the route's order; none whose page stands elsewhere. */
async function servedCollectionViews(): Promise<readonly CollectionView[]> {
  const slugs = (await collectionPageSlugs()).filter((slug) => collectionElsewhere(slug) === undefined);
  const views = await Promise.all(slugs.map(async (slug) => demoCollectionPage(slug)?.view ?? (await getCollection("el", slug))));
  return views.filter((view): view is CollectionView => view !== null);
}

/**
 * The other collections a collection's page offers (round 15: the tile layout's «Παρόμοιες συλλογές»): up to four of its
 * category, those of its sub-category first, read from the records so that a new record joins them with no code.
 */
export async function loadSimilarCollections(view: CollectionView): Promise<readonly CollectionView[]> {
  return similarCollections(view, await servedCollectionViews());
}
