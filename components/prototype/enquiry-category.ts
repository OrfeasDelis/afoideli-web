// The category an enquiry is about (D-07): Home's entries for the categories that hold nothing yet lead to Contact with the
// request type and the category preset, /contact?type=info&category=<id>#enquiry (lib/content/routes.ts, contactPath). The
// form shows the category as what the request is about and sends its id; the server writes the category's label in the
// email. Both read the label from the taxonomy (content/taxonomy/categories.json), never from the address: an id is one
// of the category list's entries (nav.ts), a category of the taxonomy or the sub-category the list shows as an entry of its
// own (Terrazzo, a tile look), and any other id names nothing.
import type { Locale } from "@/lib/content/constants";
import { categoryLabel, isCategory, navCategoryIds, promotedSubOf, subCategoryLabel } from "./nav";

/** A category the request is about: its id, and its label in the page's language. */
export interface EnquiryCategory {
  readonly id: string;
  readonly label: string;
}

/** The labels of an entry of the category list, as the taxonomy writes them: the category's, and the sub-category's if it is one. */
function labelsOf(id: string, locale: Locale): { readonly category: string; readonly sub: string | null } | null {
  if (!navCategoryIds().includes(id)) return null;
  const promoted = promotedSubOf(id);
  if (promoted === undefined) return isCategory(id) ? { category: categoryLabel(id, locale), sub: null } : null;
  const sub = subCategoryLabel(promoted.category, promoted.sub, locale);
  return sub === undefined || !isCategory(promoted.category) ? null : { category: categoryLabel(promoted.category, locale), sub };
}

/** The category an address names, with its label in the page's language (a sub-category by its own label); null for any other id. */
export function enquiryCategory(id: string, locale: Locale): EnquiryCategory | null {
  const labels = labelsOf(id, locale);
  return labels === null ? null : { id, label: labels.sub ?? labels.category };
}

/** Every category a request may be about, by its id, with its label for the email: Greek, a sub-category after its category. */
export function enquiryCategoryNames(): ReadonlyMap<string, string> {
  return new Map(
    navCategoryIds().flatMap((id) => {
      const labels = labelsOf(id, "el");
      return labels === null ? [] : [[id, labels.sub === null ? labels.category : `${labels.category} · ${labels.sub}`] as const];
    }),
  );
}
