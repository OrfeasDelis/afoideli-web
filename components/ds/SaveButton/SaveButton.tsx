// The system's save toggle, tpl.saveButton in bundle.js (CollectionCard and ModelCard READMEs; bundle.css .ad-savebtn):
// 44 × 44 over the top-right corner of a card's image, always visible. It adds the item to the saved list, which is an
// enquiry list, never a cart. aria-pressed carries its state, and its label names the item: «Προσθήκη στη λίστα
// επιλογών: Pierre Vive», or, once saved, «Αφαίρεση από τη λίστα επιλογών: Pierre Vive». Server markup until step 1.9
// wires it to the saved list.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ariaFlag } from "@/components/ds/html";
import { Icon } from "@/components/ds/Icon";

export interface SaveButtonProps {
  /** The item's name, exactly as the manufacturer writes it: it completes the label. */
  readonly name: string;
  /** Whether the saved list holds the item: the button is then pressed and offers to remove it. */
  readonly saved?: boolean;
}

export function SaveButton({ name, saved = false }: SaveButtonProps): ReactElement {
  const t = useTranslations("ds");
  return (
    <button
      type="button"
      className="ad-savebtn"
      aria-pressed={ariaFlag(saved)}
      aria-label={`${t(saved ? "removeFrom" : "save")}: ${name}`}
    >
      <Icon name="save" className="ad-i-off" />
      <Icon name="save-filled" className="ad-i-on" />
    </button>
  );
}
