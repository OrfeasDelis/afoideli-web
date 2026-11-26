"use client";
// The saved list in a component: the store through useSyncExternalStore, so every save toggle, the header count and
// the drawer show the same list, as the original Shortlist README asks ("the count updates everywhere"). The server
// and hydration render it empty; the first effect loads storage, after the page has loaded.
import { useEffect, useSyncExternalStore } from "react";
import { savedList, type SavedItem, type SavedListStore } from "./saved-list";

export interface SavedList {
  readonly items: readonly SavedItem[];
  /** The header badge writes it as data-count, which the stylesheet hides at 0. */
  readonly count: number;
  has(id: string): boolean;
  add(item: SavedItem): void;
  remove(id: string): void;
  /** Adds or removes the item; true when it is saved afterwards, to choose the toast's words. */
  toggle(item: SavedItem): boolean;
}

export function useSavedList(store: SavedListStore = savedList): SavedList {
  const items = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  useEffect(() => {
    store.load();
  }, [store]);
  return {
    items,
    count: items.length,
    has: (id) => items.some((item) => item.id === id),
    add: store.add,
    remove: store.remove,
    toggle: store.toggle,
  };
}
