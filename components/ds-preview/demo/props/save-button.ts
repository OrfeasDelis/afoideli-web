// tpl.saveButton's arguments as SaveButton's props (step 1.7). The template takes the item to save
// (components/index.d.ts, SavedItem) and the language; the button shows only the item's name, in its label. The rest
// of the item travels in data-ad-save, a behaviour hook that the saved list reads. What the preview route's toggles
// save leads to "#", as the previews link (SITE_PLAN.md 4.7); the parity and behaviour tests give the system's items a
// page of the site instead (tests/parity/props/save-button.ts, itemPage), since only such an item outlives a reload.
import * as z from "zod";
import type { SaveButtonProps } from "@/components/ds/SaveButton";
import { Lang } from "../schemas";

const SaveButtonArgs = z.tuple([z.object({ name: z.string() }), Lang]);

/** SaveButton's props for one call of tpl.saveButton(item, lang). */
export function saveButtonProps(args: readonly unknown[]): SaveButtonProps {
  const [item] = SaveButtonArgs.parse(args);
  return { name: item.name };
}
