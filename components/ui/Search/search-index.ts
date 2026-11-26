// The search panel's index and what a query finds in it, after the original bundle.js's bindSearch. The index is what
// getSearchIndex (lib/content) returns: brands, collections and products, each with its name, the line shown under
// it, its page, a thumbnail and extra words to match, such as its summary. A query finds the entries whose folded
// name, line and extra words hold every token of the folded query; at most twelve are shown, in the index's order,
// grouped by kind in the order the kinds first appear among them, as bindSearch groups its results. The site's own
// search fields (components/shell/SearchPicks) match through lib/search instead.
import { foldSearchText } from "./search-text";

/** The kinds of record the site's search finds; each is one result group. */
export type SearchKind = "brand" | "collection" | "product";

/** One entry of the search index: the content layer's SearchEntry (lib/content/views.ts), in the page's language. */
export interface SearchEntry {
  readonly kind: SearchKind;
  /** The record's name, exactly as the manufacturer writes it: the result's title, where the match is underlined. */
  readonly name: string;
  /** The line under the name: the brand, and the type of a product. */
  readonly meta: string;
  /** The record's page. */
  readonly href: string;
  /** The thumbnail's address, a path on this site, or null for none. */
  readonly image: string | null;
  /** More text that finds the entry without being shown: a summary, the collection of a product. */
  readonly extra: string;
}

/** The most results shown at once (the original bindSearch's limit). */
export const MAX_RESULTS = 12;

/** An entry with the folded text a query is matched against, folded once per index. */
export interface PreparedEntry {
  readonly entry: SearchEntry;
  readonly haystack: string;
}

/** A group of results: the entries of one kind, and the position of its first entry among all the results shown. */
export interface SearchGroup {
  readonly kind: SearchKind;
  readonly start: number;
  readonly entries: readonly SearchEntry[];
}

/** The index with each entry's name, line and extra words folded for matching. */
export function prepareSearchIndex(index: readonly SearchEntry[]): readonly PreparedEntry[] {
  return index.map((entry) => ({ entry, haystack: foldSearchText(`${entry.name} ${entry.meta} ${entry.extra}`) }));
}

/** The entries that hold every token, in the index's order, at most MAX_RESULTS; none without a token. */
export function findEntries(index: readonly PreparedEntry[], tokens: readonly string[]): readonly SearchEntry[] {
  if (tokens.length === 0) return [];
  return index
    .filter(({ haystack }) => tokens.every((token) => haystack.includes(token)))
    .slice(0, MAX_RESULTS)
    .map(({ entry }) => entry);
}

/** The results grouped by kind, in the order the kinds first appear; the results show group after group. */
export function groupEntries(found: readonly SearchEntry[]): readonly SearchGroup[] {
  const kinds = [...new Set(found.map((entry) => entry.kind))];
  return kinds.reduce<readonly SearchGroup[]>((groups, kind) => {
    const start = groups.reduce((count, group) => count + group.entries.length, 0);
    return [...groups, { kind, start, entries: found.filter((entry) => entry.kind === kind) }];
  }, []);
}
