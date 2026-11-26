// tpl.shortlistDrawer's options as Shortlist's props. The template takes the language, the drawer's id, and whether it
// is open and in its preview form (inline); it writes the list empty, and the package fills it from its store. The
// site's Shortlist reads the saved list and leads «Αίτημα για τις επιλογές» to the Contact page's form, so its props
// are the drawer's id, which the header's saved-list button names (listId), where the list leads, whether the drawer
// starts open, and its preview form.
import * as z from "zod";
import type { ShortlistProps } from "@/components/ui/Shortlist";
import { Lang } from "../schemas";

const ShortlistOptions = z.strictObject({
  lang: Lang,
  id: z.string(),
  open: z.boolean().optional(),
  inline: z.boolean().optional(),
});

export const ShortlistArgs = z.tuple([ShortlistOptions]);

/** Where a demo saved list leads: the Contact page's enquiry form. */
export const ENQUIRY_HREF = "/contact#enquiry";

/** Shortlist's props for one call of tpl.shortlistDrawer(options). */
export function shortlistProps(args: readonly unknown[], enquiryHref = ENQUIRY_HREF): ShortlistProps {
  const [{ id, open, inline }] = ShortlistArgs.parse(args);
  return { id, enquiryHref, open, inline };
}
