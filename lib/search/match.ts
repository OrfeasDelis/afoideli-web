// What a query finds in the search document (BR-02; wave 8): every entry whose folded name, line and extra words hold every
// word of the query, in the document's order (brands, then collections, then products, each in the catalogue's order). The
// header's and the menu's fields show the first few with the true count; the results page lists them all. The same function
// runs in the browser, over the loaded document, and on the server for the results page, so both always agree. Pure.
import type { SearchDocument, SearchEntry } from "./document.ts";
import { foldText, queryTokens } from "./text.ts";

/** The document with each entry's text folded once, as every query is matched against it. */
export interface PreparedSearch {
  readonly entries: readonly SearchEntry[];
  readonly haystacks: readonly string[];
}

/** A query's matches: the first ones, up to a limit, and how many there are in all. */
export interface SearchAnswer {
  readonly total: number;
  readonly entries: readonly SearchEntry[];
}

/** The document, prepared for matching. */
export function prepareSearch(document: SearchDocument): PreparedSearch {
  return { entries: document.entries, haystacks: document.entries.map((entry) => foldText(`${entry.name} ${entry.meta} ${entry.extra}`)) };
}

/** Every entry that holds every word of the query, in the document's order; none for a blank query. */
export function findAll(prepared: PreparedSearch, query: string): readonly SearchEntry[] {
  const tokens = queryTokens(query);
  if (tokens.length === 0) return [];
  return prepared.entries.filter((_, index) => tokens.every((token) => prepared.haystacks[index]?.includes(token) === true));
}

/** The first `limit` matches of the query and the count of all of them. */
export function searchAnswer(prepared: PreparedSearch, query: string, limit: number): SearchAnswer {
  const found = findAll(prepared, query);
  return { total: found.length, entries: found.slice(0, limit) };
}
