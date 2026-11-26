"use client";
// The saved-list drawer, tpl.shortlistDrawer with bundle.js's renderShortlist and its remove click (step 1.9; Shortlist
// README; 30-accessibility.md, the keyboard table; SITE_PLAN.md 3.9). A dialog with aria-modal (useDrawer, step 1.8,
// through DrawerFrame): the header's saved-list button opens it by its id (SiteHeader's listId, components/ui/Drawer);
// focus moves to its close button, stays inside and returns to the opener; Escape, the scrim and the close button close
// it, and the page behind is inert. Its title counts the saved items; its body lists them (SavedItems) from the page's
// saved list, which is read after the page loads, so the server renders the empty state. Removing an item hands focus
// to the item that takes its place, the one before, or the close button, where the system's list drops it. The one
// primary action, «Αίτημα για τις επιλογές», leads to the Contact page's form, which reads the saved list in the browser
// and attaches each item as a removable chip (R-27; components/ui/EnquiryForm, saved-items.ts): a link, so that it goes
// to Contact without scripting too, which closes the drawer on the way (DrawerFrame), as the system's enquiry click does.
// The note under it says the list is not an order.
import { useTranslations } from "next-intl";
import { useRef, type ReactElement } from "react";
import { buttonAt, useDrawer, useFocusAfterRender, useSavedList } from "@/components/ui/behaviour";
import { Button } from "@/components/ui/Button";
import { DrawerFrame, useDrawerTarget } from "@/components/ui/Drawer";
import { SavedCount } from "@/components/ui/SavedCount";
import { SavedItems } from "./SavedItems";

/** The space tpl.shortlistDrawer writes above the note (the value of space-2). */
const NOTE_STYLE = { marginTop: "8px" } as const;

export interface ShortlistProps {
  /** The drawer's id, which the header's saved-list button names (SiteHeader's listId). */
  readonly id: string;
  /** The Contact page's enquiry form, where «Αίτημα για τις επιλογές» leads (SITE_PLAN.md 1.3, 3.9): a final address. */
  readonly enquiryHref: string;
  /** Open on first render, as the previews show it; a page opens it from the header's button. */
  readonly open?: boolean;
  /** The preview form (.ad-drawer--inline): not modal, and the link leaves it open. */
  readonly inline?: boolean;
}

export function Shortlist({ id, enquiryHref, open = false, inline = false }: ShortlistProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("tpl.shortlistDrawer");
  const drawer = useDrawer({ defaultOpen: open, inline });
  useDrawerTarget(id, drawer);
  const { items, remove } = useSavedList();
  const list = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const focusLater = useFocusAfterRender();
  const onRemove = (item: string, index: number): void => {
    remove(item);
    focusLater(() => buttonAt(list.current, index) ?? closeButton.current);
  };
  const title = (
    <span className="ad-h3">
      {`${ds("shortlist")} (`}
      <SavedCount />
      {")"}
    </span>
  );
  return (
    <DrawerFrame id={id} label={ds("shortlist")} drawer={drawer} inline={inline} head={title} closeRef={closeButton}>
      <div className="ad-drawer__body">
        <div ref={list}>
          <SavedItems items={items} onRemove={onRemove} />
        </div>
      </div>
      <div className="ad-drawer__foot">
        <Button variant="primary" block href={enquiryHref}>
          {ds("sendList")}
        </Button>
        <p className="ad-caption" style={NOTE_STYLE}>
          {t("notAnOrder")}
        </p>
      </div>
    </DrawerFrame>
  );
}
