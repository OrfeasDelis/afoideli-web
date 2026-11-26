// The original design package's save toggle and toast as its own behaviour leaves them, for comparing the React
// toggle and toast after a click. In bundle.js a click on a [data-ad-save] button toggles the item in AfoiDeli.store;
// the store syncs every save button (syncSave: aria-pressed and the label) and the save handler calls its private
// toast(), which fills [data-ad-toast] with the check icon and «Προστέθηκε στη λίστα επιλογών: <name>» (or
// «Αφαιρέθηκε…») and shows it for 2.6 s. Here tpl.saveButton and tpl.toast run in a page of their own
// (system-page.ts), the button is clicked, and the page is closed, its toast timer and its store with it, before the
// markup is returned.
import type { Lang } from "./harness.ts";
import { mountSystemPage } from "./system-page.ts";

/** The original's markup after the clicks. */
export interface SystemSaveClick {
  /** The save button, synced with the store. */
  readonly button: string;
  /** The toast, holding the message of the last click. */
  readonly toast: string;
}

/** The item a save button carries in its data-ad-save hook (components/index.d.ts, SavedItem). */
export interface SystemSavedItem {
  readonly id: string;
  readonly name: string;
  readonly brand: string;
  readonly kind?: string;
  readonly image?: string;
  readonly sel?: string;
}

/**
 * tpl.saveButton(item, lang) and tpl.toast(), mounted in a page whose language is lang, after `clicks` clicks on the
 * button: one click saves the item, a second removes it again. The save handler reads the page's language from the
 * nearest data-lang, which the page sets.
 */
export function systemSaveClick(item: SystemSavedItem, lang: Lang, clicks = 1): SystemSaveClick {
  const page = mountSystemPage(lang, (render) => render("saveButton", item, lang) + render("toast"));
  try {
    for (let click = 0; click < clicks; click += 1) page.click("[data-ad-save]");
    return { button: page.markup("[data-ad-save]"), toast: page.markup("[data-ad-toast]") };
  } finally {
    page.close();
  }
}
