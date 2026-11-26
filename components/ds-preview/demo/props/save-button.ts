// tpl.saveButton's arguments as SaveButton's props. The template takes the item to save
// (design-system/vendor/components/index.d.ts, SavedItem) and the language; the button shows only the item's name, in
// its label. The rest of the item travels in data-ad-save, a behaviour hook that the saved list reads. What the preview
// route's toggles save leads to "#", as the previews link; the parity and behaviour tests give the package's items a
// page of the site instead (tests/parity/props/save-button.ts, itemPage), since only such an item outlives a reload.
import * as z from "zod";
import type { SaveButtonProps } from "@/components/ui/SaveButton";
import { Lang } from "../schemas";

const SaveButtonArgs = z.tuple([z.object({ name: z.string() }), Lang]);

/** SaveButton's props for one call of tpl.saveButton(item, lang). */
export function saveButtonProps(args: readonly unknown[]): SaveButtonProps {
  const [item] = SaveButtonArgs.parse(args);
  return { name: item.name };
}
