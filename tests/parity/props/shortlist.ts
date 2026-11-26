// The original design package's side of the saved-list drawer: tpl.shortlistDrawer as its own behaviour leaves it.
// The template writes the list empty, and AfoiDeli.init fills it from the original's store (renderShortlist): the
// empty state, or one row per saved item. The props adapter is components/ds-preview/demo/props/shortlist.ts.
import * as z from "zod";
import type { SavedItem } from "@/components/ui/behaviour";
import { ShortlistArgs } from "@/components/ds-preview/demo/props/shortlist";
import { mountSystemPage, type SystemSavedItem } from "../component-parity.ts";
import { itemPage } from "./save-button.ts";

/** A saved item's thumbnail in the original's list, which the site writes through next/image (withSizedThumbnails). */
export const SAVED_THUMBNAIL = ".ad-shortlist__item > img";

const SavedKind = z.enum(["collection", "selection", "model", "programme"]);

/** The original's saved item as the site's saved list keeps it: with its page (itemPage), a collection by default. */
export function siteItem(item: SystemSavedItem): SavedItem {
  return {
    id: item.id,
    kind: SavedKind.parse(item.kind ?? "collection"),
    name: item.name,
    brand: item.brand,
    href: itemPage(item.id),
    ...(item.image ? { image: item.image } : {}),
    ...(item.sel ? { sel: item.sel } : {}),
  };
}

/** The part of the original's store, AfoiDeli.store, that fills the list. */
interface SystemStore {
  add(item: SystemSavedItem): void;
}

function isSystemStore(value: unknown): value is SystemStore {
  return typeof value === "object" && value !== null && typeof Reflect.get(value, "add") === "function";
}

/**
 * tpl.shortlistDrawer(options), mounted with the original's behaviour while its store holds the items, after a click on
 * the remove button of each id in `removed`, in order. Each call has a page of its own (system-page.ts).
 */
export function systemShortlist(args: readonly unknown[], items: readonly SystemSavedItem[] = [], removed: readonly string[] = []): string {
  const [options] = ShortlistArgs.parse(args);
  const fill = (api: object): void => {
    const store: unknown = Reflect.get(api, "store");
    if (!isSystemStore(store)) throw new Error("AfoiDeli.store has no add");
    items.forEach((item) => store.add(item));
  };
  const page = mountSystemPage(options.lang, (render) => render("shortlistDrawer", options), fill);
  try {
    removed.forEach((id) => page.click(`[data-ad-remove="${id}"]`));
    return page.markup();
  } finally {
    page.close();
  }
}
