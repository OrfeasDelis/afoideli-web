// The header's search index (round 17): the demo dataset's entries that lead to a prototype page, then the content layer's
// brands, collections and products, each page once, so a new record is found with no code. A placeholder seed is no result.
// Since wave 6 a collection is also found by the taxonomy's words for where it is filed; since wave 9 a product by the names
// of the finishes its record documents and by its category's label.
import type { SearchEntry } from "@/components/ds/Search";
import { withWords } from "@/lib/search/words";

const PLACEHOLDER = "[PLACEHOLDER]";

/** The demo's entries first; then each record whose page none of them leads to, once; never a placeholder seed. */
export function mergeSearchIndex(demo: readonly SearchEntry[], records: readonly SearchEntry[]): readonly SearchEntry[] {
  const seen = new Set(demo.map((entry) => entry.href));
  const fresh = records.filter((entry) => !entry.name.includes(PLACEHOLDER) && !seen.has(entry.href));
  return [...demo, ...fresh.filter((entry, index) => fresh.findIndex((other) => other.href === entry.href) === index)];
}

/**
 * The entries with the words of their place added to what finds them, by their page's address (round 17, wave 6): a
 * collection is found by the names the menu files it under («Φυσικό terrazzo», «Όψη πέτρας»), and shows them nowhere.
 */
export function withPlaces(entries: readonly SearchEntry[], places: ReadonlyMap<string, readonly string[]>): readonly SearchEntry[] {
  return entries.map((entry) => {
    const words = places.get(entry.href) ?? [];
    return entry.kind !== "collection" || words.length === 0 ? entry : { ...entry, extra: [entry.extra, ...words].filter((part) => part !== "").join(" ") };
  });
}

/**
 * The entries with the words a product's record is also found by added to what finds it, by its page's address (round 17,
 * wave 9; the owner's answer of 2026-11-23): its category's label and the names of the finishes it documents, each word once
 * (lib/search/words.ts). They show nowhere; a brand, a collection and a demo page are left as they are.
 */
export function withProductWords(entries: readonly SearchEntry[], words: ReadonlyMap<string, readonly string[]>): readonly SearchEntry[] {
  return entries.map((entry) => (entry.kind === "product" ? withWords(entry, words.get(entry.href) ?? []) : entry));
}
