"use client";
// A configurator's selection in the address (query.ts): the query string through useSyncExternalStore, so that a reload
// or a shared link restores the choices and the back and forward buttons follow them. A change replaces the current
// history entry, so that choosing a finish does not fill the history with steps. The server and hydration render the
// defaults (an empty query); the browser's query applies once the page has loaded.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseQuery, withQuery, type Query } from "./query";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

const readSearch = (): string => window.location.search;
const readServerSearch = (): string => "";

export type QueryPatch = Readonly<Record<string, string | null>>;

export function useQuery(): readonly [Query, (patch: QueryPatch) => void] {
  const search = useSyncExternalStore(subscribe, readSearch, readServerSearch);
  const query = useMemo(() => parseQuery(search), [search]);
  const update = useCallback((patch: QueryPatch) => {
    const next = withQuery(window.location.search, patch);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${next}${window.location.hash}`);
    for (const listener of listeners) listener();
  }, []);
  return [query, update];
}
