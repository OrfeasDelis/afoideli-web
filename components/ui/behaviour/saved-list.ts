// The saved-list store: the items a visitor keeps for an enquiry, in localStorage under one key, as the original
// Shortlist's README asks of production (design-system/vendor/components/Shortlist). Storage is read once, after the
// page loads (load(), from an effect), never while rendering; every access is guarded, and where storage is blocked or
// full the list carries on in memory for the page's lifetime. What storage returns is validated, since another script
// or an older version may have written it: an address that is not a path on this site is refused, and so is an image
// that is not a picture the image optimizer serves (lib/security/images.ts: a file of the site's image folders, or, with
// MEDIA_BASE_URL set, of the picture store's /media/ folder), which is how the list shows it.
import * as z from "zod/mini";
import { isOptimizableImageAddress } from "@/lib/security/images";

/** The one storage key; the version changes if the stored shape ever does. */
export const SAVED_LIST_KEY = "afoideli:saved-list:v1";

/**
 * The original SavedItem (design-system/vendor/components/index.d.ts) plus the item's address. Never a quantity or a
 * price.
 */
export interface SavedItem {
  readonly id: string;
  readonly kind: "collection" | "selection" | "model" | "programme";
  readonly name: string;
  readonly brand: string;
  readonly image?: string;
  /** The exact selection, as the list shows it: «Loire · Noble · 120×280 cm · 6 mm». */
  readonly sel?: string;
  /** The item's page on this site. */
  readonly href: string;
}

/** The part of the Web Storage API the store uses. */
export type SavedListStorage = Pick<Storage, "getItem" | "setItem">;

export interface SavedListStore {
  /** useSyncExternalStore's subscribe; while anyone listens, other tabs' changes to the key are followed. */
  subscribe(listener: () => void): () => void;
  getSnapshot(): readonly SavedItem[];
  /** Always empty: the server, and hydration, render the list before storage is read. */
  getServerSnapshot(): readonly SavedItem[];
  /** Reads storage the first time it is called; later calls do nothing. */
  load(): void;
  add(item: SavedItem): void;
  remove(id: string): void;
  /** Adds or removes the item; true when it is saved afterwards. */
  toggle(item: SavedItem): boolean;
  has(id: string): boolean;
}

/**
 * A path on this site: one leading slash, not two, and no backslash or control character anywhere. The URL parser
 * that resolves the link or the image drops tabs and newlines and, for http and https, reads a backslash as a slash,
 * so "/\example.com" and "/<tab>/example.com" name another host just as "//example.com" does. No path the site
 * writes holds either character.
 */
const sitePath = z.string().check(z.regex(/^\/(?!\/)[^\\\p{Cc}]*$/u));

/**
 * A file under one of the image optimizer's folders, or of the picture store's /media/ folder with MEDIA_BASE_URL set (the
 * build's value), each segment a plain name: no query, no dot segment, no escape.
 */
const optimizableImage = z.string().check(z.refine((address) => isOptimizableImageAddress(address)));

const savedItemSchema = z.object({
  id: z.string().check(z.minLength(1)),
  kind: z.enum(["collection", "selection", "model", "programme"]),
  name: z.string().check(z.minLength(1)),
  brand: z.string(),
  image: z.optional(optimizableImage),
  sel: z.optional(z.string()),
  href: sitePath,
});

const EMPTY: readonly SavedItem[] = Object.freeze([]);

/** A list as the store keeps it: frozen, and EMPTY when empty, so that an empty list keeps one identity. */
function freezeList(list: SavedItem[]): readonly SavedItem[] {
  return list.length === 0 ? EMPTY : Object.freeze(list);
}

/** The list with the item added at the end, or the same list when an item of that id is on it. */
function withItem(items: readonly SavedItem[], item: SavedItem): readonly SavedItem[] {
  return items.some((entry) => entry.id === item.id) ? items : freezeList([...items, item]);
}

/** The list without the item of that id, or the same list when no item of that id is on it. */
function withoutItem(items: readonly SavedItem[], id: string): readonly SavedItem[] {
  return items.some((entry) => entry.id === id) ? freezeList(items.filter((entry) => entry.id !== id)) : items;
}

/** The valid items of what storage held, each id once, in order; nothing when the text is not a JSON list. */
function parseSavedItems(text: string | null): readonly SavedItem[] {
  if (text === null) return EMPTY;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return EMPTY;
  }
  if (!Array.isArray(data)) return EMPTY;
  const valid = data.flatMap((entry: unknown): SavedItem[] => {
    const result = savedItemSchema.safeParse(entry);
    return result.success ? [result.data] : [];
  });
  return freezeList(valid.filter((item, index) => valid.findIndex((other) => other.id === item.id) === index));
}

/** The browser's localStorage. Reading the property itself throws where the browser blocks storage. */
function browserStorage(): SavedListStorage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

/** Storage behind try/catch: where the browser blocks it or it is full, nothing throws. */
interface GuardedStorage {
  /** What storage holds, or null when it cannot be read: the list then stays as it is in memory. */
  read(): readonly SavedItem[] | null;
  write(items: readonly SavedItem[]): void;
}

function guardedStorage(getStorage: () => SavedListStorage | null): GuardedStorage {
  return {
    read: () => {
      try {
        const storage = getStorage();
        return storage === null ? null : parseSavedItems(storage.getItem(SAVED_LIST_KEY));
      } catch {
        return null;
      }
    },
    write: (items) => {
      try {
        getStorage()?.setItem(SAVED_LIST_KEY, JSON.stringify(items));
      } catch {
        // Blocked or full: the list is already updated in memory, the fallback the original Shortlist README asks for.
      }
    },
  };
}

/**
 * useSyncExternalStore's subscribe for the store's listeners. While any listens, `onOtherTab` runs when another tab
 * changes the key, or clears storage (an event that names no key).
 */
function subscribeWithOtherTabs(listeners: Set<() => void>, onOtherTab: () => void): SavedListStore["subscribe"] {
  const onStorage = (event: StorageEvent): void => {
    if (event.key === null || event.key === SAVED_LIST_KEY) onOtherTab();
  };
  return (listener) => {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  };
}

export function createSavedListStore(getStorage: () => SavedListStorage | null = browserStorage): SavedListStore {
  const storage = guardedStorage(getStorage);
  const listeners = new Set<() => void>();
  let items = EMPTY;
  let loaded = false;

  /** Puts `next` in place of the list and tells the listeners; null, from storage that cannot be read, keeps it. */
  const replace = (next: readonly SavedItem[] | null): void => {
    if (next === null || next === items) return;
    items = next;
    for (const listener of listeners) listener();
  };

  const load = (): void => {
    if (loaded) return;
    loaded = true;
    replace(storage.read());
  };

  /** Loads the list, then applies `change`: a list that changed is kept in memory and written to storage. */
  const update = (change: (current: readonly SavedItem[]) => readonly SavedItem[]): void => {
    load();
    const next = change(items);
    if (next === items) return;
    replace(next);
    storage.write(next);
  };

  const has = (id: string): boolean => items.some((item) => item.id === id);

  return {
    subscribe: subscribeWithOtherTabs(listeners, () => replace(storage.read())),
    getSnapshot: () => items,
    getServerSnapshot: () => EMPTY,
    load,
    add: (item) => update((current) => withItem(current, item)),
    remove: (id) => update((current) => withoutItem(current, id)),
    toggle: (item) => {
      load();
      const saved = !has(item.id);
      update((current) => (saved ? withItem(current, item) : withoutItem(current, item.id)));
      return saved;
    },
    has,
  };
}

/** The page's saved list, shared by every save toggle, the header count, the drawer and the enquiry form. */
export const savedList: SavedListStore = createSavedListStore();
