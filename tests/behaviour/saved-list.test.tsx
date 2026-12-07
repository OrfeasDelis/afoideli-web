// @vitest-environment jsdom
// The saved-list store (components/ui/behaviour/saved-list.ts), as the original design package's Shortlist README asks
// of production: browser storage under one key holds the original's SavedItem plus the item's address; it is read
// after the page loads; every access is guarded, and the list works in memory when storage is blocked; the count
// updates everywhere. No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLayoutEffect, type ReactElement } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSavedListStore,
  SAVED_LIST_KEY,
  useSavedList,
  type SavedItem,
  type SavedListStorage,
  type SavedListStore,
} from "@/components/ui/behaviour";

const PIERRE_VIVE: SavedItem = {
  id: "kronos-pierre-vive",
  kind: "collection",
  name: "Pierre Vive",
  brand: "Kronos",
  href: "/collections/kronos-pierre-vive",
};

const HIGHLINE: SavedItem = {
  id: "kronos-dave-cabinet-highline",
  kind: "model",
  name: "Dave Cabinet Highline",
  brand: "Kronos",
  image: "/media/kronos-dave-cabinet-highline.jpg",
  sel: "Pierre Vive Morvan Noble",
  href: "/en/products/kronos-dave-cabinet-highline",
};

/** Storage that throws on every access, as a browser that blocks it does. */
const BLOCKED: SavedListStorage = {
  getItem: () => {
    throw new DOMException("The operation is insecure.", "SecurityError");
  },
  setItem: () => {
    throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
  },
};

function stored(): unknown {
  const text = window.localStorage.getItem(SAVED_LIST_KEY);
  return text === null ? null : JSON.parse(text);
}

interface CountedStorage extends SavedListStorage {
  /** How often the list has been read from storage. */
  reads(): number;
}

/**
 * Storage that holds `items` under the key and counts its reads. When `full`, every write throws, as a full storage's
 * does.
 */
function countedStorage(
  items: readonly SavedItem[],
  { full = false }: { readonly full?: boolean } = {},
): CountedStorage {
  let reads = 0;
  return {
    getItem: (key) => {
      reads += 1;
      return key === SAVED_LIST_KEY && items.length > 0 ? JSON.stringify(items) : null;
    },
    setItem: () => {
      if (full) throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    },
    reads: () => reads,
  };
}

interface FirstCommitProps {
  readonly store: SavedListStore;
  /** Called when the count first reaches the page, before any effect of that render has run. */
  readonly onFirstCommit: () => void;
}

/** The header count, which tells the test when it first reaches the page. */
function CountOnFirstCommit({ store, onFirstCommit }: FirstCommitProps): ReactElement {
  const { count } = useSavedList(store);
  useLayoutEffect(() => {
    onFirstCommit();
  }, [onFirstCommit]);
  return (
    <span className="ad-count" data-count={count}>
      {count}
    </span>
  );
}

function Count({ store }: { readonly store: SavedListStore }): ReactElement {
  const { count } = useSavedList(store);
  return (
    <span className="ad-count" data-count={count}>
      {count}
    </span>
  );
}

function SaveToggle({ store, item }: { readonly store: SavedListStore; readonly item: SavedItem }): ReactElement {
  const list = useSavedList(store);
  const saved = list.has(item.id);
  return (
    <button type="button" className="ad-savebtn" aria-pressed={saved ? "true" : "false"} onClick={() => list.toggle(item)}>
      {item.name}
    </button>
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the saved-list store", () => {
  it("keeps the original design package's SavedItem plus its address under one storage key", () => {
    const store = createSavedListStore();
    store.add(PIERRE_VIVE);
    store.add(HIGHLINE);
    expect(window.localStorage).toHaveLength(1);
    expect(stored()).toEqual([PIERRE_VIVE, HIGHLINE]);
  });

  it("reads storage only when it is loaded, after the page loads, and a later page sees what an earlier one saved", () => {
    createSavedListStore().add(PIERRE_VIVE);
    const nextPage = createSavedListStore();
    expect(nextPage.getSnapshot()).toEqual([]);
    nextPage.load();
    expect(nextPage.getSnapshot()).toEqual([PIERRE_VIVE]);
    expect(nextPage.has(PIERRE_VIVE.id)).toBe(true);
  });

  it("adds an item once, removes it, and toggles it, saying whether it is now saved", () => {
    const store = createSavedListStore();
    store.add(PIERRE_VIVE);
    store.add(PIERRE_VIVE);
    expect(store.getSnapshot()).toEqual([PIERRE_VIVE]);
    expect(store.toggle(HIGHLINE)).toBe(true);
    expect(store.toggle(PIERRE_VIVE)).toBe(false);
    expect(store.getSnapshot()).toEqual([HIGHLINE]);
    store.remove(HIGHLINE.id);
    store.remove("[test] not saved");
    expect(store.getSnapshot()).toEqual([]);
    expect(stored()).toEqual([]);
  });

  it("works in memory when every storage access throws", () => {
    const store = createSavedListStore(() => BLOCKED);
    expect(() => store.load()).not.toThrow();
    expect(store.toggle(PIERRE_VIVE)).toBe(true);
    store.add(HIGHLINE);
    expect(store.getSnapshot()).toEqual([PIERRE_VIVE, HIGHLINE]);
    store.remove(PIERRE_VIVE.id);
    expect(store.has(PIERRE_VIVE.id)).toBe(false);
    expect(store.getSnapshot()).toEqual([HIGHLINE]);
  });

  it("works in memory when the browser refuses access to storage itself", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("The operation is insecure.", "SecurityError");
    });
    const store = createSavedListStore();
    expect(() => store.load()).not.toThrow();
    store.add(PIERRE_VIVE);
    expect(store.getSnapshot()).toEqual([PIERRE_VIVE]);
  });

  it.each([
    ["text that is not JSON", "[test] not JSON"],
    ["JSON that is not a list", JSON.stringify({ items: [PIERRE_VIVE] })],
    ["an item without its address", JSON.stringify([{ ...PIERRE_VIVE, href: undefined }])],
    ["an item of an unknown kind", JSON.stringify([{ ...PIERRE_VIVE, kind: "[test] kind" }])],
    ["a script address", JSON.stringify([{ ...PIERRE_VIVE, href: "javascript:void(0)" }])],
    ["an address on another site", JSON.stringify([{ ...PIERRE_VIVE, href: "https://example.com/x" }])],
    ["a protocol-relative address", JSON.stringify([{ ...PIERRE_VIVE, href: "//example.com/x" }])],
    // The URL parser reads a backslash as a slash and drops tabs and newlines: each of these four names example.com.
    ["an address with a backslash as its second slash", JSON.stringify([{ ...PIERRE_VIVE, href: "/\\example.com/x" }])],
    ["an address with a tab between its two slashes", JSON.stringify([{ ...PIERRE_VIVE, href: "/\t/example.com/x" }])],
    [
      "an address with a line feed between its two slashes",
      JSON.stringify([{ ...PIERRE_VIVE, href: "/\n/example.com/x" }]),
    ],
    [
      "an address with a carriage return between its two slashes",
      JSON.stringify([{ ...PIERRE_VIVE, href: "/\r/example.com/x" }]),
    ],
    ["an address holding a control character", JSON.stringify([{ ...PIERRE_VIVE, href: "/collections/x\u007f" }])],
    ["an image on another site", JSON.stringify([{ ...PIERRE_VIVE, image: "https://example.com/x.jpg" }])],
    [
      "an image with a backslash as its second slash",
      JSON.stringify([{ ...PIERRE_VIVE, image: "/\\example.com/x.jpg" }]),
    ],
    // The list shows an image through the image optimizer, which serves its folders only (lib/security/images.ts): an
    // image outside them would be a broken thumbnail, and a request the optimizer refuses.
    ["an image outside the folders the image optimizer serves", JSON.stringify([{ ...PIERRE_VIVE, image: "/api/photo.jpg" }])],
    ["an image that climbs out of its folder", JSON.stringify([{ ...PIERRE_VIVE, image: "/media/../api/photo.jpg" }])],
    ["an image that climbs out with encoded dots", JSON.stringify([{ ...PIERRE_VIVE, image: "/media/%2e%2e/api/photo.jpg" }])],
    ["an image with a query", JSON.stringify([{ ...PIERRE_VIVE, image: "/media/photo.jpg?w=1" }])],
  ])("ignores %s", (_label, text) => {
    window.localStorage.setItem(SAVED_LIST_KEY, text);
    const store = createSavedListStore();
    store.load();
    expect(store.getSnapshot()).toEqual([]);
  });

  // With MEDIA_BASE_URL set (lib/media-base.ts: the build's value, the process's under the tests), a saved item's picture
  // is the picture store's address, which the list keeps; the store's other folders and other sites stay refused.
  it("keeps a picture of the store's /media/ folder with MEDIA_BASE_URL set, and refuses it without", () => {
    const store = "https://abc123.public.blob.vercel-storage.com";
    const saved = { ...HIGHLINE, image: `${store}/media/kronos/kronos-dave/highline.webp` };
    const elsewhere = { ...PIERRE_VIVE, image: `${store}/private/a.webp` };
    window.localStorage.setItem(SAVED_LIST_KEY, JSON.stringify([saved, elsewhere]));
    vi.stubEnv("MEDIA_BASE_URL", store);
    try {
      const withStore = createSavedListStore();
      withStore.load();
      expect(withStore.getSnapshot()).toEqual([saved]);
    } finally {
      vi.unstubAllEnvs();
    }
    const without = createSavedListStore();
    without.load();
    expect(without.getSnapshot()).toEqual([]);
  });

  it("keeps the valid items of a list that holds some invalid ones, and each item once", () => {
    window.localStorage.setItem(
      SAVED_LIST_KEY,
      JSON.stringify([PIERRE_VIVE, { id: "[test] broken" }, PIERRE_VIVE, HIGHLINE]),
    );
    const store = createSavedListStore();
    store.load();
    expect(store.getSnapshot()).toEqual([PIERRE_VIVE, HIGHLINE]);
  });

  it("follows another tab's changes to the same key", () => {
    const store = createSavedListStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.load();
    window.localStorage.setItem(SAVED_LIST_KEY, JSON.stringify([HIGHLINE]));
    window.dispatchEvent(
      new StorageEvent("storage", { key: SAVED_LIST_KEY, storageArea: window.localStorage }),
    );
    expect(store.getSnapshot()).toEqual([HIGHLINE]);
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it("reads storage once, so items kept in memory while storage is full stay on the list", () => {
    const storage = countedStorage([], { full: true });
    const store = createSavedListStore(() => storage);
    store.load();
    store.add(PIERRE_VIVE);
    expect(store.toggle(HIGHLINE)).toBe(true);
    store.remove("[test] not saved");
    store.load();
    expect(store.getSnapshot()).toEqual([PIERRE_VIVE, HIGHLINE]);
    expect(storage.reads()).toBe(1);
  });

  it("reads storage again for another tab's change to its key or to all of storage, not to other keys", () => {
    const storage = countedStorage([PIERRE_VIVE]);
    const store = createSavedListStore(() => storage);
    const unsubscribe = store.subscribe(() => undefined);
    store.load();
    expect(storage.reads()).toBe(1);

    window.dispatchEvent(new StorageEvent("storage", { key: "[test] another key" }));
    expect(storage.reads()).toBe(1);
    window.dispatchEvent(new StorageEvent("storage", { key: SAVED_LIST_KEY }));
    expect(storage.reads()).toBe(2);
    // Another tab cleared storage: the event names no key.
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(storage.reads()).toBe(3);

    unsubscribe();
    window.dispatchEvent(new StorageEvent("storage", { key: SAVED_LIST_KEY }));
    expect(storage.reads()).toBe(3);
  });

  it("gives immutable snapshots: frozen, new on each change, the same when nothing changes", () => {
    const store = createSavedListStore();
    store.load();
    const empty = store.getSnapshot();
    store.remove(PIERRE_VIVE.id);
    expect(store.getSnapshot()).toBe(empty);
    store.add(PIERRE_VIVE);
    const one = store.getSnapshot();
    expect(one).not.toBe(empty);
    expect(Object.isFrozen(one)).toBe(true);
    expect(store.getServerSnapshot()).toEqual([]);
  });
});

describe("useSavedList", () => {
  it("renders an empty list on the server and reads storage after hydration, with no mismatch", async () => {
    window.localStorage.setItem(SAVED_LIST_KEY, JSON.stringify([PIERRE_VIVE, HIGHLINE]));
    const store = createSavedListStore();
    const html = renderToString(<Count store={store} />);
    expect(html).toContain('data-count="0"');

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    const recoverable = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, <Count store={store} />, { onRecoverableError: recoverable });
    });
    expect(container.querySelector(".ad-count")).toHaveAttribute("data-count", "2");
    expect(recoverable).not.toHaveBeenCalled();
    act(() => root?.unmount());
    container.remove();
  });

  it("does not read storage while rendering, on the server or in the browser's first render", async () => {
    const storage = countedStorage([PIERRE_VIVE, HIGHLINE]);
    const store = createSavedListStore(() => storage);
    const readsAtFirstCommit: number[] = [];
    const page = <CountOnFirstCommit store={store} onFirstCommit={() => readsAtFirstCommit.push(storage.reads())} />;

    const html = renderToString(page);
    expect(storage.reads()).toBe(0);

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, page);
    });
    expect(readsAtFirstCommit).toEqual([0]);
    expect(storage.reads()).toBe(1);
    expect(container.querySelector(".ad-count")).toHaveAttribute("data-count", "2");
    act(() => root?.unmount());
    container.remove();
  });

  it("updates every component that shows the list when one of them changes it", async () => {
    const user = userEvent.setup();
    const store = createSavedListStore();
    render(
      <div className="ad-page">
        <Count store={store} />
        <SaveToggle store={store} item={PIERRE_VIVE} />
        <SaveToggle store={store} item={HIGHLINE} />
      </div>,
    );
    const counter = document.querySelector(".ad-count");
    expect(counter).toHaveAttribute("data-count", "0");

    await user.click(screen.getByRole("button", { name: "Pierre Vive" }));
    await user.click(screen.getByRole("button", { name: "Dave Cabinet Highline" }));
    expect(counter).toHaveAttribute("data-count", "2");
    expect(screen.getByRole("button", { name: "Pierre Vive" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Pierre Vive" }));
    expect(counter).toHaveAttribute("data-count", "1");
    expect(screen.getByRole("button", { name: "Pierre Vive" })).toHaveAttribute("aria-pressed", "false");
    expect(stored()).toEqual([HIGHLINE]);
  });
});
