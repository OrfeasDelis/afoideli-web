// The saved list's items as the site's form attaches them on Contact (R-27; SITE_PLAN.md 3.9, Saved list into the
// form): each a removable chip with its brand, its name and its selection, which the request sends with the item's page.
// What storage holds was validated when it was read (components/ds/behaviour/saved-list.ts); an item the server would
// still refuse (words too long or holding a character that cannot be sent) is not attached, and an address that is not
// a plain path of this site is left out, rather than have the server refuse the whole request.
import type { SavedItem } from "@/components/ds/behaviour";
import { ATTACHMENT_LIMITS, hasUnsendableCharacter, isSitePath } from "@/lib/mail/rules";
import type { EnquiryContextItem } from "./types";

/** A saved item's words: its brand and name, then its selection («Kronos Pierre Vive · Loire · Noble · 120×280 cm»). */
export function savedLabel(item: Pick<SavedItem, "brand" | "name" | "sel">): string {
  const name = [item.brand, item.name].filter((part) => part.trim() !== "").join(" ");
  return item.sel === undefined || item.sel.trim() === "" ? name : `${name} · ${item.sel}`;
}

/** A saved item as the request attaches it, or null for one the server would refuse. */
export function savedContextItem(item: SavedItem): EnquiryContextItem | null {
  const label = savedLabel(item);
  if (label.trim() === "" || label.length > ATTACHMENT_LIMITS.label || hasUnsendableCharacter(label, false)) return null;
  return { id: `saved:${item.id}`, label, kind: "saved", ...(isSitePath(item.href) ? { href: item.href } : {}) };
}
