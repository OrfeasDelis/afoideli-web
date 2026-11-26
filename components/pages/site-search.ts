// The site's search index (round 17): the demo's entries in the review stage, then the brands, collections and products the
// content layer serves, each page once (search-index.ts), each collection also found by the taxonomy's words for where it is
// filed (wave 6: «Φυσικό terrazzo» finds Matheria, under Natural materials).
// Wave 8 (RD-02, CD-02, BR-09): the index left the pages. It is one document per language (lib/search/document.ts), made once
// per server process, as the content it is made of is read once per process; the frame hands the search fields only its
// address, which names its version, and the route under /search/index serves it. The results page reads the same document.
// The document holds what the stage serves and nothing of a visitor's request, so its address can be kept by any browser.
// Wave 8 (BR-03): it carries the owner's synonyms of its language (content/site/synonyms.json), which both the fields and
// the results page read through lib/search/match.ts.
// Wave 9 (the owner's answer of 2026-11-23, «Yes: the finish names the makers print, and each product's category»): a
// product record is also found by its category's label and by the names of the finishes it documents, in the page's
// language, as the data layer gives them; never by a finish its record does not document.
import type { SearchEntry as SystemSearchEntry } from "@/components/ui/Search";
import { getSearchIndex, listProducts } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { searchSynonyms } from "@/lib/content/synonyms";
import { category as taxonomyCategory } from "@/lib/content/taxonomy";
import { searchDocument, type SearchDocument } from "@/lib/search/document";
import { collectionPlaces } from "./catalogue-records";
import { demoSearchEntries } from "./demo-catalogue";
import { categoryIds, searchIndexHref } from "./nav";
import { mergeSearchIndex, withPlaces, withProductWords } from "./search-index";

/**
 * The words each product record is also found by, by its page's address (wave 9): its category's label, then the names of
 * the finishes its record documents, which the data layer's cards with finishes carry (those of status «documented» alone).
 * A product filed under no category has its finishes only; one that documents no finish, its label only.
 */
async function productWords(locale: Locale): Promise<ReadonlyMap<string, readonly string[]>> {
  const [all, filed] = await Promise.all([
    listProducts(locale, { finishes: true }),
    Promise.all(categoryIds().map(async (id) => ({ label: taxonomyCategory(id, locale)?.label, cards: (await listProducts(locale, { category: id, finishes: true })).items }))),
  ]);
  const labels = new Map(filed.flatMap(({ label, cards }) => (label === undefined ? [] : cards.map((card) => [card.href, label] as const))));
  return new Map(
    all.items.map((card) => [card.href, [labels.get(card.href), ...(card.finishes ?? []).map((finish) => finish.name)].filter((word): word is string => word !== undefined)]),
  );
}

/** The site's search index in the page's language. */
export async function siteSearchIndex(locale: Locale): Promise<readonly SystemSearchEntry[]> {
  const [records, places, words] = await Promise.all([getSearchIndex(locale), collectionPlaces(locale), productWords(locale)]);
  return withProductWords(withPlaces(mergeSearchIndex(demoSearchEntries(locale), records), places), words);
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
