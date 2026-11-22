// The search index every page's frame hands its search fields (round 17): the demo's entries in the review stage, then the
// brands, collections and products the content layer serves, each page once (search-index.ts), each collection also found
// by the taxonomy's words for where it is filed (wave 6: «Φυσικό terrazzo» finds Matheria, under Natural materials).
import type { SearchEntry } from "@/components/ds/Search";
import { getSearchIndex } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { collectionPlaces } from "./catalogue-records";
import { demoSearchEntries } from "./demo-catalogue";
import { mergeSearchIndex, withPlaces } from "./search-index";

/** The site's search index in the page's language. */
export async function siteSearchIndex(locale: Locale): Promise<readonly SearchEntry[]> {
  const [records, places] = await Promise.all([getSearchIndex(locale), collectionPlaces(locale)]);
  return withPlaces(mergeSearchIndex(demoSearchEntries(locale), records), places);
}
