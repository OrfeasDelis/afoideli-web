// The saved list's items as the site's form attaches them on Contact (R-27; SITE_PLAN.md 3.9, Saved list into the
// form): each a removable chip with its brand, its name and its selection, which the request sends with the item's page.
// What storage holds was validated when it was read (components/ui/behaviour/saved-list.ts); an item the server would
// still refuse (words too long or holding a character that cannot be sent), or one whose address is not a record's page
// of this site (isItemPath), is not attached, rather than have the server refuse the whole request. The words are the
// chip's only: the request sends the address, and the server writes the record's own words (finding 2 of the review).
import type { SavedItem } from "@/components/ui/behaviour";
import { ATTACHMENT_LIMITS, hasUnsendableCharacter, isItemPath } from "@/lib/mail/rules";
import type { EnquiryContextItem } from "./types";

/** A saved item's words: its brand and name, then its selection («Kronos Pierre Vive · Loire · Noble · 120×280 cm»). */
export function savedLabel(item: Pick<SavedItem, "brand" | "name" | "sel">): string {
  const name = [item.brand, item.name].filter((part) => part.trim() !== "").join(" ");
  return item.sel === undefined || item.sel.trim() === "" ? name : `${name} · ${item.sel}`;
}

/**
 * A saved item as the request attaches it, or null for one the server would refuse. Its chip is what it shows and what
 * it sends, its page and its words: entries of the list that give the same page in the same words, under ids of their
 * own, are one chip, removed together (follow-up 2 of the security re-check), while two selections of one page stay
 * two.
 */
export function savedContextItem(item: SavedItem): EnquiryContextItem | null {
  const label = savedLabel(item);
  if (label.trim() === "" || label.length > ATTACHMENT_LIMITS.label || hasUnsendableCharacter(label, false) || !isItemPath(item.href)) return null;
  return { id: `saved:${item.href} ${label}`, label, kind: "saved", href: item.href };
}
