// What the header's and the menu's search field offers as the visitor types: the site's own search index, matched as the
// whole site matches it (components/ds/Search: Greek folding, every token of the query held by the name, line or extra words).
// A query of one character offers nothing, as the system's SearchPicks does (value.trim().length > 1).
import { findEntries, type PreparedEntry, type SearchEntry } from "@/components/ds/Search/search-index";
import { queryTokens } from "@/components/ds/Search/search-text";

/** The shortest query that is matched. */
export const MIN_QUERY_LENGTH = 2;
/** The most picks listed under the field. */
export const MAX_PICKS = 8;

/** The picks for a query, in the index's order: none for a short query or when nothing holds every token. */
export function findPicks(prepared: readonly PreparedEntry[], query: string): readonly SearchEntry[] {
  const trimmed = query.trim();
  if (trimmed.length < MIN_QUERY_LENGTH) return [];
  return findEntries(prepared, queryTokens(trimmed)).slice(0, MAX_PICKS);
}

/** The option the arrow keys leave active: down moves on to the next pick, up back to none (the field), neither beyond the list. */
export function nextActive(active: number, key: "ArrowDown" | "ArrowUp", count: number): number {
  if (count === 0) return -1;
  return key === "ArrowDown" ? Math.min(active + 1, count - 1) : Math.max(active - 1, -1);
}
