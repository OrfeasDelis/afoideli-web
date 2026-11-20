// The header's search index (round 17): the demo dataset's entries that lead to a prototype page, then the content layer's
// brands, collections and products, each page once, so a new record is found with no code. A placeholder seed is no result.
import type { SearchEntry } from "@/components/ds/Search";

const PLACEHOLDER = "[PLACEHOLDER]";

/** The demo's entries first; then each record whose page none of them leads to, once; never a placeholder seed. */
export function mergeSearchIndex(demo: readonly SearchEntry[], records: readonly SearchEntry[]): readonly SearchEntry[] {
  const seen = new Set(demo.map((entry) => entry.href));
  const fresh = records.filter((entry) => !entry.name.includes(PLACEHOLDER) && !seen.has(entry.href));
  return [...demo, ...fresh.filter((entry, index) => fresh.findIndex((other) => other.href === entry.href) === index)];
}
