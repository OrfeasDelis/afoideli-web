// tpl.shortlistDrawer's options as Shortlist's props (step 1.9), and the system's saved-list drawer as its own
// behaviour leaves it. The template takes the language, the drawer's id, and whether it is open and in its preview
// form (inline); it writes the list empty, and AfoiDeli.init fills it from the system's store (renderShortlist): the
// empty state, or one row per saved item. The port reads the site's saved list and leads «Αίτημα για τις επιλογές» to
// the Contact page's form (SITE_PLAN.md 3.9), so its props are the drawer's id, which the header's saved-list button
// names (listId), where the list leads, whether the drawer starts open, and its preview form.
import * as z from "zod";
import type { SavedItem } from "@/components/ds/behaviour";
import type { ShortlistProps } from "@/components/ds/Shortlist";
import { mountSystemPage, type SystemSavedItem } from "../component-parity.ts";
import { itemPage } from "./save-button.ts";
import { Lang } from "./schemas.ts";

const ShortlistOptions = z.strictObject({
  lang: Lang,
  id: z.string(),
  open: z.boolean().optional(),
  inline: z.boolean().optional(),
});

const ShortlistArgs = z.tuple([ShortlistOptions]);

/** Where the tests' saved list leads: the Contact page's enquiry form (SITE_PLAN.md 1.3 and 3.9). */
export const ENQUIRY_HREF = "/contact#enquiry";

/** A saved item's thumbnail in the system's list, which the site writes through next/image (withSizedThumbnails). */
export const SAVED_THUMBNAIL = ".ad-shortlist__item > img";

/** Shortlist's props for one call of tpl.shortlistDrawer(options). */
export function shortlistProps(args: readonly unknown[], enquiryHref = ENQUIRY_HREF): ShortlistProps {
  const [{ id, open, inline }] = ShortlistArgs.parse(args);
  return { id, enquiryHref, open, inline };
}

const SavedKind = z.enum(["collection", "selection", "model", "programme"]);

/** The system's saved item as the site's saved list keeps it: with its page (itemPage), a collection by default. */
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

/** The part of the system's store, AfoiDeli.store, that fills the list. */
interface SystemStore {
  add(item: SystemSavedItem): void;
}

function isSystemStore(value: unknown): value is SystemStore {
  return typeof value === "object" && value !== null && typeof Reflect.get(value, "add") === "function";
}

/**
 * tpl.shortlistDrawer(options), mounted with the system's behaviour while its store holds the items, after a click on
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
