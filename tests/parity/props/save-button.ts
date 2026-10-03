// tpl.saveButton's arguments as SaveButton's props (step 1.7), and the system's markup of the saved state. The
// template takes the item to save (components/index.d.ts, SavedItem) and the language; the button shows only the item's
// name, in its label. The rest of the item travels in data-ad-save, a behaviour hook that the saved list of step 1.9
// reads. The language is the page's: the test renders React in it.
import { JSDOM } from "jsdom";
import * as z from "zod";
import type { SaveButtonProps } from "@/components/ds/SaveButton";
import { afoiDeli } from "../component-parity.ts";
import { Lang } from "./schemas.ts";

const SaveButtonArgs = z.tuple([z.object({ name: z.string() }), Lang]);

/** SaveButton's props for one call of tpl.saveButton(item, lang). */
export function saveButtonProps(args: readonly unknown[]): SaveButtonProps {
  const [item] = SaveButtonArgs.parse(args);
  return { name: item.name };
}

/** What syncSave reads of a button's data-ad-save: the item's id. */
const SavedItem = z.object({ id: z.string() });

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
