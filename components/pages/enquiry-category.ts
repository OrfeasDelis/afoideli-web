// The category an enquiry is about (D-07): Home's entries for the categories that hold nothing yet lead to Contact with the
// request type and the category preset, /contact?type=info&category=<id>#enquiry (lib/content/routes.ts, contactPath). The
// form shows the category as what the request is about and sends its id; the server writes the category's label in the
// email. Both read the label from the taxonomy (content/taxonomy/categories.json), never from the address: an id is one
// of the category list's entries (nav.ts), each a category of the taxonomy, and any other id names nothing (round 17,
// wave 6: Terrazzo, once a tile look listed as an entry of its own, moved under Natural materials and is no entry).
import type { Locale } from "@/lib/content/constants";
import { categoryLabel, isCategory, navCategoryIds } from "./nav";

/** A category the request is about: its id, and its label in the page's language. */
export interface EnquiryCategory {
  readonly id: string;
  readonly label: string;
}

/** The label of an entry of the category list, as the taxonomy writes it; null for any other id. */
function labelOf(id: string, locale: Locale): string | null {
  return navCategoryIds().includes(id) && isCategory(id) ? categoryLabel(id, locale) : null;
}

/** The category an address names, with its label in the page's language; null for any other id. */
export function enquiryCategory(id: string, locale: Locale): EnquiryCategory | null {
  const label = labelOf(id, locale);
  return label === null ? null : { id, label };
}

/** Every category a request may be about, by its id, with its Greek label for the email. */
export function enquiryCategoryNames(): ReadonlyMap<string, string> {
  return new Map(
    navCategoryIds().flatMap((id) => {
      const label = labelOf(id, "el");
      return label === null ? [] : [[id, label] as const];
    }),
  );
}
