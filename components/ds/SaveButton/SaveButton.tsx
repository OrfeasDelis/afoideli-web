// The system's save toggle, tpl.saveButton in bundle.js (CollectionCard and ModelCard READMEs; bundle.css .ad-savebtn):
// 44 × 44 over the top-right corner of a card's image, always visible. It adds the item to the saved list, which is an
// enquiry list, never a cart. aria-pressed carries its state, and its label names the item: «Προσθήκη στη λίστα
// επιλογών: Pierre Vive», or, once saved, «Αφαίρεση από τη λίστα επιλογών: Pierre Vive». This is the view: SaveToggle
// (step 1.9) renders it with the saved list's state and its click.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ariaFlag, cx } from "@/components/ds/html";
import { Icon } from "@/components/ds/Icon";
import type { ButtonBehaviour, PreviewState } from "@/components/ds/types";
import type { SaveMark } from "./SaveMark";

export interface SaveButtonProps {
  /** The item's name, exactly as the manufacturer writes it: it completes the label. */
  readonly name: string;
  /** Whether the saved list holds the item: the button is then pressed and offers to remove it. */
  readonly saved?: boolean;
  /** The click SaveToggle gives it (step 1.9). */
  readonly behaviour?: ButtonBehaviour;
  readonly state?: PreviewState;
  /** The prototype's plus, which turns into a cross when saved (SaveMark.tsx); the system's two icons by default. */
  readonly mark?: SaveMark;
}

export function SaveButton({ name, saved = false, behaviour, state, mark = "system" }: SaveButtonProps): ReactElement {
  const t = useTranslations("ds");
  const plus = mark === "plus";
  return (
    <button
      type="button"
      className={cx("ad-savebtn", plus && "site-savebtn", state)}
      aria-pressed={ariaFlag(saved)}
      aria-label={`${t(saved ? "removeFrom" : "save")}: ${name}`}
      {...behaviour}
    >
      {plus ? (
        <Icon name="plus" />
      ) : (
        <>
          <Icon name="save" className="ad-i-off" />
          <Icon name="save-filled" className="ad-i-on" />
        </>
      )}
    </button>
  );
}
