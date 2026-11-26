// The system's side of the save button (steps 1.7 and 1.9): the item its markup saves, and its markup in the saved
// state. The template writes the item to save into data-ad-save, a behaviour hook that the saved list reads; step 1.9's
// SaveToggle takes that item, plus the item's page (savedItemOf), a page of the site (itemPage), so that the tests can
// prove what outlives a reload. The preview route's own items lead to "#" instead (SITE_PLAN.md 4.7). The props adapter
// is components/ds-preview/demo/props/save-button.ts.
import { JSDOM } from "jsdom";
import * as z from "zod";
import type { SavedItem as SiteSavedItem } from "@/components/ui/behaviour";
import { afoiDeli } from "../component-parity.ts";

/** The page a test gives a system item: a path on this site, as the saved list keeps across loads (SITE_PLAN.md 3.9). */
export function itemPage(id: string): string {
  return `/collections/${encodeURIComponent(id)}`;
}

/** What syncSave reads of a button's data-ad-save: the item's id. */
const SavedItem = z.object({ id: z.string() });

/** The system's SavedItem as its templates write it into data-ad-save; an empty image or selection means none. */
const SystemSavedItem = z.object({
  id: z.string().min(1),
  kind: z.enum(["collection", "selection", "model", "programme"]).optional(),
  name: z.string().min(1),
  brand: z.string(),
  image: z.string().optional(),
  sel: z.string().optional(),
});

/**
 * The item the first save button of the markup saves, as SaveToggle takes it: the system's SavedItem from its
 * data-ad-save hook, with the template's default kind (a card without one saves a collection), an empty image or
 * selection left out, as a view gives none, and the item's page added (itemPage), which the system does not keep.
 */
export function savedItemOf(html: string): SiteSavedItem {
  const button = JSDOM.fragment(html).querySelector("[data-ad-save]");
  if (!button) throw new Error(`No save button in: ${html.slice(0, 120)}`);
  const item = SystemSavedItem.parse(JSON.parse(button.getAttribute("data-ad-save") ?? "null"));
  return {
    id: item.id,
    kind: item.kind ?? "collection",
    name: item.name,
    brand: item.brand,
    href: itemPage(item.id),
    ...(item.image ? { image: item.image } : {}),
    ...(item.sel ? { sel: item.sel } : {}),
  };
}

/** The part of the system's saved list, AfoiDeli.store, that the saved state needs. */
interface SystemStore {
  add(item: { readonly id: string }): void;
  remove(id: string): void;
}

function isSystemStore(value: unknown): value is SystemStore {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "add") === "function" &&
    typeof Reflect.get(value, "remove") === "function"
  );
}

/** The ids of the items that the markup's save buttons offer to save. */
function savedIds(html: string): readonly string[] {
  return [...JSDOM.fragment(html).querySelectorAll("[data-ad-save]")].map(
    (button) => SavedItem.parse(JSON.parse(button.getAttribute("data-ad-save") ?? "null")).id,
  );
}

/**
 * The system's markup once its saved list holds every item the markup offers to save: AfoiDeli.init syncs each save
 * button with the store (bundle.js, syncSave), so it is pressed and its label offers to remove the item, as the
 * CollectionCard preview shows a saved card. The store is emptied again before this returns.
 */
export function systemSaved(html: string): string {
  const store: unknown = Reflect.get(afoiDeli, "store");
  if (!isSystemStore(store)) throw new Error("AfoiDeli.store has no add and remove");
  const host = JSDOM.fragment("<div></div>").firstElementChild;
  if (!host) throw new Error("JSDOM gave no element to mount the markup into");
  const ids = savedIds(html);
  ids.forEach((id) => store.add({ id }));
  try {
    afoiDeli.mount(host, html);
    return host.innerHTML;
  } finally {
    ids.forEach((id) => store.remove(id));
  }
}
