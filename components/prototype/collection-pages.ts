// What /collections/<slug> serves (round 13, task B): every collection record the content layer serves at this stage and
// every demo collection, each through the one collection template, with no list of slugs to keep. A record whose one
// canonical page stands elsewhere (nav.ts, COLLECTION_PAGES_ELSEWHERE) is listed too, so that its address answers with a
// permanent redirect there; any other slug is Not found. The prototype is Greek only (the (site) layout answers Not found
// under /en), so records are read in Greek and the redirect targets are the Greek addresses.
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

/** Where a slug's page stands when it is not the collection template, or undefined. */
export function collectionElsewhere(slug: string): string | undefined {
  return COLLECTION_PAGES_ELSEWHERE[slug];
}

/** The page of a slug: a demo collection through its adapter, else a served record; null for any other slug. */
export async function loadCollectionPage(slug: string): Promise<CollectionPageData | null> {
  const demoPage = demoCollectionPage(slug);
  if (demoPage !== null) return { ...demoPage, slots: collectionSlots(slug) };
  const view = await getCollection("el", slug);
  return view === null ? null : { view, openIssues: [], slots: collectionSlots(slug) };
}
