// What the header's and the menu's search field offers as the visitor types (the system's SearchPicks): matched as the whole
// site matches (lib/search/match.ts: Greek folding, every word of the query held by the name, line or extra words), over the
// search document the field loaded. A query of one character offers nothing, as the system's SearchPicks does
// (value.trim().length > 1). Wave 8 (BR-02): the field shows the first eight picks and knows how many there are in all; when
// there are more, a last option leads to the results page with every match, and so does the only option when the document
// could not be loaded, since the results page searches on the server. Wave 9 (the owner's answer of 2026-11-23, «Open the
// results page»): Enter opens the option the arrows chose, and with none chosen the results page with the query, as the
// design's own header submits its field (_ds_nav.js), whether the document has loaded, is on its way or failed.
import type { SearchEntry } from "@/lib/search/document";
import { searchAnswer, type PreparedSearch, type SearchAnswer } from "@/lib/search/match";

/** The shortest query that is matched. */
export const MIN_QUERY_LENGTH = 2;
/** The most picks listed under the field. */
export const MAX_PICKS = 8;

/** The search's two addresses in the page's language: the document the field loads, and the results page. */
export interface SearchAddresses {
  readonly index: string;
  readonly results: string;
}

/** An option under the field: a pick, or the results page with every match (`total` unknown when the document did not load). */
export type PickOption = { readonly kind: "pick"; readonly entry: SearchEntry } | { readonly kind: "all"; readonly href: string; readonly total: number | null };

/** Where the field stands: the document loading, failed, or loaded and this query's answer. */
export type PickState = { readonly status: "idle" | "loading" | "failed"; readonly answer: null } | { readonly status: "ready"; readonly answer: SearchAnswer };

/** Whether a query is long enough to be matched. */
export const isAsking = (query: string): boolean => query.trim().length >= MIN_QUERY_LENGTH;

/** The picks for a query, the first MAX_PICKS in the document's order, with the count of all: none for a short query. */
export function findPicks(prepared: PreparedSearch, query: string): SearchAnswer {
  return isAsking(query) ? searchAnswer(prepared, query, MAX_PICKS) : { total: 0, entries: [] };
}

/** The results page with the query: /search?q=…, the query trimmed and encoded. */
export function resultsAddress(results: string, query: string): string {
  return `${results}?q=${encodeURIComponent(query.trim())}`;
}

/** The options under the field: its picks, then every match when there are more; only every match when nothing loaded. */
export function pickOptions(state: PickState, query: string, results: string): readonly PickOption[] {
  if (!isAsking(query)) return [];
  if (state.status === "failed") return [{ kind: "all", href: resultsAddress(results, query), total: null }];
  if (state.status !== "ready") return [];
  const picks = state.answer.entries.map((entry): PickOption => ({ kind: "pick", entry }));
  return state.answer.total > picks.length ? [...picks, { kind: "all", href: resultsAddress(results, query), total: state.answer.total }] : picks;
}

/** The address an option opens. */
export const optionHref = (option: PickOption): string => (option.kind === "pick" ? option.entry.href : option.href);

/**
 * The line under a pick's name, after the word for its kind (`kind`, in the page's language): a brand's is that word alone
 * (wave 9, the owner's answer of 2026-11-23, «Show the word «Brand» alone»; the brand's summary still finds it, unseen); a
 * collection's and a product's go on with their own line (the brand; the brand and the type), which is left out where it
 * only repeats the word.
 */
export function pickLine(kind: string, entry: Pick<SearchEntry, "kind" | "meta">): string {
  return entry.kind === "brand" || entry.meta === "" || entry.meta === kind ? kind : `${kind} · ${entry.meta}`;
}

/**
 * Where Enter leads: the option the arrows made active; with none active, the results page with the query, once the query is
 * long enough to be matched; nowhere for a shorter one, which the field does not search for.
 */
export function enterHref(options: readonly PickOption[], active: number, query: string, results: string): string | null {
  const chosen = active >= 0 ? options[active] : undefined;
  if (chosen !== undefined) return optionHref(chosen);
  return isAsking(query) ? resultsAddress(results, query) : null;
}

/** The option the arrow keys leave active: down moves on to the next pick, up back to none (the field), neither beyond the list. */
export function nextActive(active: number, key: "ArrowDown" | "ArrowUp", count: number): number {
  if (count === 0) return -1;
  return key === "ArrowDown" ? Math.min(active + 1, count - 1) : Math.max(active - 1, -1);
}
