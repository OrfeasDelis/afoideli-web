// The system's drawer around a panel (bundle.css section 6, .ad-drawer; tpl.mobileNav, tpl.searchDrawer,
// tpl.shortlistDrawer and tpl.filterSheet write it alike): the dialog with its label, the scrim behind the panel (a
// «Κλείσιμο» button that Tab never reaches), the panel's head, which holds the logo or a title and the close button,
// then the body the drawer gives, and its foot where it has one. Its state and its keys come from the 1.8 useDrawer the
// drawer component holds: role="dialog" and aria-modal on .ad-drawer, `hidden` while closed, focus moved in, trapped
// and returned, Escape, the scrim and the close button. The preview form (`inline`, .ad-drawer--inline) sits in the
// page and is not modal. Every ported drawer renders through it: the mobile navigation, the search drawer, the saved
// list and the filter sheet (.ad-drawer--bottom).
//
// One addition: a link followed inside the drawer closes it. The system's pages load anew on every link, which closes
// any drawer; the site's layout keeps its drawers across client-side navigation, so the mobile navigation, the search
// drawer and the saved list would otherwise stay open over the page they lead to. A click with a modifier key, which
// opens the link elsewhere, leaves the drawer open, and so does the preview form.
import { useTranslations } from "next-intl";
import type { CSSProperties, MouseEvent, ReactElement, ReactNode, Ref } from "react";
import type { Drawer } from "@/components/ui/behaviour";
import { IconButton } from "@/components/ui/Button";
import { cx } from "@/components/ui/html";

export interface DrawerFrameProps {
  /**
   * The drawer's id: the element's, and the one a header button names (drawer-targets.ts). Left out, the dialog keeps
   * the id its useDrawer generates, as the filter sheet, which its own button opens, does.
   */
  readonly id?: string;
  /** The dialog's name, in the page's language: «Μενού», «Αναζήτηση». */
  readonly label: string;
  /** The drawer's state and props, from the component's useDrawer. */
  readonly drawer: Drawer;
  /** The preview form, in the page's flow and not modal. */
  readonly inline?: boolean;
  /** The system's modifier of the drawer: ad-drawer--bottom, the filter sheet that rises from the bottom. */
  readonly className?: string;
  /** What the head shows before the close button: the logo, or the drawer's title. */
  readonly head: ReactNode;
  /** The close button, for a drawer that hands focus to it (the saved list, once its last item is removed). */
  readonly closeRef?: Ref<HTMLButtonElement>;
  /** The panel's own inline style, as a template writes it (the search drawer's width). */
  readonly panelStyle?: CSSProperties;
  /** The panel's body, and its foot where it has one. */
  readonly children: ReactNode;
}

/** Whether a click follows a link: a main-button click with no modifier key, on a link or inside one. */
function followsLink(event: MouseEvent<HTMLElement>): boolean {
  const modified = event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
  return !modified && event.target instanceof Element && event.target.closest("a[href]") !== null;
}

export function DrawerFrame(props: DrawerFrameProps): ReactElement {
  const { id, label, drawer, inline = false, className, head, closeRef, panelStyle, children } = props;
  const ds = useTranslations("ds");
  const onPanelClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (!inline && followsLink(event)) drawer.close();
  };
  return (
    <div
      className={cx("ad-drawer", className, inline && "ad-drawer--inline")}
      aria-label={label}
      {...drawer.dialogProps}
      id={id ?? drawer.dialogProps.id}
    >
      <button type="button" className="ad-drawer__scrim" aria-label={ds("close")} {...drawer.scrimProps} />
      <div className="ad-drawer__panel" style={panelStyle} onClick={onPanelClick}>
        <div className="ad-drawer__head">
          {head}
          <IconButton icon="close" label={ds("close")} behaviour={{ ...drawer.closeButtonProps, ref: closeRef }} />
        </div>
        {children}
      </div>
    </div>
  );
}
