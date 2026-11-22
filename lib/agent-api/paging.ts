// A page of the agent API's history (CD-09): GET /changesets and GET /publishes answer the HISTORY_PAGE newest, and the
// address of the next page, /changesets/before/<id> or /publishes/before/<id>, which names the last one shown. No address
// takes a query (docs/agent-api.md), so the place in the list travels as a path segment, checked as an id.
import { AgentApiError } from "./errors.ts";
import { HISTORY_PAGE } from "./limits.ts";
import { API_PREFIX } from "./routes.ts";

export interface Page<T> {
  readonly items: readonly T[];
  /** The address of the next page, or null when this one holds the oldest. */
  readonly next: string | null;
}

/**
 * The page of `newest` (newest first) after the item whose id is `before` (from the first item when null); `list` names
 * the address: "changesets" or "publishes". An id the list does not hold answers 404.
 */
export function pageOf<T extends { readonly id: string }>(newest: readonly T[], before: string | null, list: "changesets" | "publishes", size = HISTORY_PAGE): Page<T> {
  const start = before === null ? 0 : newest.findIndex((item) => item.id === before) + 1;
  if (start === 0 && before !== null) {
    throw new AgentApiError("not_found", `the list holds no ${list === "changesets" ? "changeset" : "publish"} ${before}: start again from GET /${list}`);
  }
  const items = newest.slice(start, start + size);
  const last = items.at(-1);
  return { items, next: start + size < newest.length && last !== undefined ? `${API_PREFIX}/${list}/before/${last.id}` : null };
}
