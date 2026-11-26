"use client";
// The save toggle (step 1.9; Shortlist README; bundle.js: syncSave and the save click in bindGlobal). It saves the
// system's SavedItem plus the item's page in the page's saved list (components/ui/behaviour, step 1.8) and confirms
// with the page's toast: «Προστέθηκε στη λίστα επιλογών: <name>» or «Αφαιρέθηκε από τη λίστα επιλογών: <name>». Every
// toggle of the item and every count follow, since they read the one list. Its state is aria-pressed and its label,
// as syncSave writes them. Two forms: the card's 44 × 44 icon toggle (tpl.saveButton), whose aria-label names the item;
// and the text button of the range explorer, the info panel, the title row (M-4) and the range selector (M-6), whose
// words change from «Προσθήκη στη λίστα επιλογών» to «Στη λίστα επιλογών» while the outline icon stays, as syncSave
// leaves it. The server and hydration render it unsaved: the list is read after the page loads.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { showToast, useSavedList, type SavedItem } from "@/components/ui/behaviour";
import { Button } from "@/components/ui/Button";
import type { ButtonBehaviour, PreviewState } from "@/components/ui/types";
import { SaveButton } from "./SaveButton";
import { useSaveMark } from "./SaveMark";

interface SaveToggleItem {
  /** What the toggle saves: the system's SavedItem plus the item's page. The page and the image are paths on this site. */
  readonly item: SavedItem;
}

/** The card's toggle over its image (tpl.saveButton), the default. */
export interface CardSaveToggleProps extends SaveToggleItem {
  readonly variant?: "card";
  /** A preview's state class, as SaveButton takes it (the Shortlist preview's «Focus» cell); pages never set it. */
  readonly state?: PreviewState;
}

/** The text button: secondary in the range explorer, the info panel and the title row; ghost in the range selector. */
export interface TextSaveToggleProps extends SaveToggleItem {
  readonly variant: "secondary" | "ghost";
  /** The column's full width (.ad-btn--block), as in the range explorer and the info panel. */
  readonly block?: boolean;
}

export type SaveToggleProps = CardSaveToggleProps | TextSaveToggleProps;

/** Whether the props ask for the text button rather than the card's toggle. */
function isTextToggle(props: SaveToggleProps): props is TextSaveToggleProps {
  return props.variant === "secondary" || props.variant === "ghost";
}

export function SaveToggle(props: SaveToggleProps): ReactElement {
  const t = useTranslations("ds");
  const list = useSavedList();
  const mark = useSaveMark();
  const { item } = props;
  const saved = list.has(item.id);
  const behaviour: ButtonBehaviour = {
    onClick: () => {
      const nowSaved = list.toggle(item);
      showToast(`${t(nowSaved ? "addedToast" : "removedToast")}: ${item.name}`);
    },
  };
  if (isTextToggle(props)) {
    return (
      <Button variant={props.variant} block={props.block} icon="save" pressed={saved} behaviour={behaviour}>
        {t(saved ? "saved" : "save")}
      </Button>
    );
  }
  return <SaveButton name={item.name} saved={saved} behaviour={behaviour} state={props.state} mark={mark} />;
}
