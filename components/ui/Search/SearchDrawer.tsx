"use client";
// The original design package's search drawer (tpl.searchDrawer in design-system/vendor/components/bundle.js): the
// drawer titled «Αναζήτηση», at most 560px wide, around the search panel, a combobox at every width. Only the component
// gallery draws it: the site's search is components/shell/SearchPicks. The original header's search button opens it by
// its id (SiteHeader's searchId); the field takes focus as it opens (the original's data-ad-autofocus). Its state and
// keys are useDrawer's: the page behind is inert and does not scroll, focus stays inside and returns to the search
// button; the first Escape clears the query, the next closes the drawer. The query stays when the drawer closes, as
// the original leaves it. A result followed closes it (DrawerFrame).
import { useTranslations } from "next-intl";
import { useRef, type CSSProperties, type ReactElement } from "react";
import { useDrawer } from "@/components/ui/behaviour";
import { DrawerFrame, useDrawerTarget } from "@/components/ui/Drawer";
import { SearchPanel, type SearchPanelProps } from "./SearchPanel";

/** The panel's width and the body's top padding, as tpl.searchDrawer writes them inline. */
const PANEL_STYLE: CSSProperties = { width: "min(100%,560px)" };
const BODY_STYLE: CSSProperties = { paddingTop: "16px" };

export interface SearchDrawerProps extends Pick<SearchPanelProps, "index" | "adviserHref" | "defaultQuery"> {
  /** The drawer's id, which the header's search button names (searchId). */
  readonly id: string;
  /** Open on first render, as the previews show it. */
  readonly open?: boolean;
  /** The preview form, in the page's flow and not modal. */
  readonly inline?: boolean;
}

export function SearchDrawer({ id, open = false, inline = false, ...panel }: SearchDrawerProps): ReactElement {
  const ds = useTranslations("ds");
  const field = useRef<HTMLInputElement>(null);
  const drawer = useDrawer({ defaultOpen: open, inline, initialFocus: field });
  useDrawerTarget(id, drawer);
  return (
    <DrawerFrame
      id={id}
      label={ds("search")}
      drawer={drawer}
      inline={inline}
      head={<span className="ad-h3">{ds("search")}</span>}
      panelStyle={PANEL_STYLE}
    >
      <div className="ad-drawer__body" style={BODY_STYLE}>
        <SearchPanel {...panel} shown={drawer.open} inputRef={field} />
      </div>
    </DrawerFrame>
  );
}
