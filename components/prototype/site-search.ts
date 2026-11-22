// The site's search index (round 17): the demo's entries in the review stage, then the brands, collections and products the
// content layer serves, each page once (search-index.ts), each collection also found by the taxonomy's words for where it is
// filed (wave 6: «Φυσικό terrazzo» finds Matheria, under Natural materials).
// Wave 8 (RD-02, CD-02, BR-09): the index left the pages. It is one document per language (lib/search/document.ts), made once
// per server process, as the content it is made of is read once per process; the frame hands the search fields only its
// address, which names its version, and the route under /search/index serves it. The results page reads the same document.
// The document holds what the stage serves and nothing of a visitor's request, so its address can be kept by any browser.
// Wave 8 (BR-03): it carries the owner's synonyms of its language (content/site/synonyms.json), which both the fields and
// the results page read through lib/search/match.ts.
import type { SearchEntry as SystemSearchEntry } from "@/components/ds/Search";
import { getSearchIndex } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { searchSynonyms } from "@/lib/content/synonyms";
import { searchDocument, type SearchDocument } from "@/lib/search/document";
import { collectionPlaces } from "./catalogue-records";
import { demoSearchEntries } from "./demo-catalogue";
import { searchIndexHref } from "./nav";
import { mergeSearchIndex, withPlaces } from "./search-index";

/** The site's search index in the page's language. */
export async function siteSearchIndex(locale: Locale): Promise<readonly SystemSearchEntry[]> {
  const [records, places] = await Promise.all([getSearchIndex(locale), collectionPlaces(locale)]);
  return withPlaces(mergeSearchIndex(demoSearchEntries(locale), records), places);
}

/** A language's document, once made, with its JSON as the route sends it. */
interface Made {
  readonly document: SearchDocument;
  readonly json: string;
}

const made = new Map<Locale, Promise<Made>>();

function make(locale: Locale): Promise<Made> {
  const known = made.get(locale);
  if (known !== undefined) return known;
  const answer = siteSearchIndex(locale).then((entries): Made => {
    const document = searchDocument(entries, searchSynonyms(locale));
    return { document, json: JSON.stringify(document) };
  });
  made.set(locale, answer);
  answer.catch(() => made.delete(locale));
  return answer;
}

/** The search document of a language: made by the first page or request that asks, then the same for the process. */
export async function siteSearchDocument(locale: Locale): Promise<SearchDocument> {
  return (await make(locale)).document;
}

/** The document as the route sends it: its JSON, made once. */
export async function siteSearchJson(locale: Locale): Promise<{ readonly version: string; readonly json: string }> {
  const { document, json } = await make(locale);
  return { version: document.version, json };
}

/** Where the search fields load the document of a language from: its address, which names its version. */
export async function siteSearchHref(locale: Locale): Promise<string> {
  return searchIndexHref((await make(locale)).document.version, locale);
}
