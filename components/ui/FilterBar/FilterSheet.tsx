// The phone's filters (the original tpl.filterSheet): «Φίλτρα» opens a bottom sheet, a modal dialog (useDrawer, through
// the shared DrawerFrame with .ad-drawer--bottom: focus moves in, stays in and returns to the button, or to the first
// facet if the page has grown to 1024px and no longer draws the button; Escape, the scrim and the close button close
// it; the page behind is inert and does not scroll). It holds an accordion item per facet, the first open, each naming
// the options ticked in it, then a sticky foot with «Καθαρισμός φίλτρων» and «Εμφάνιση (n)», which closes it. It is
// the same filter state as the popovers. In the component gallery the sheet shows inline (.ad-drawer--inline) and is
// not modal.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { useDisclosure, type Drawer } from "@/components/ui/behaviour";
import { Button } from "@/components/ui/Button";
import { DrawerFrame } from "@/components/ui/Drawer";
import { Icon } from "@/components/ui/Icon";
import { FacetChecks } from "./FacetChecks";
import type { FilterFacet } from "./filtering";
import { ShowButton } from "./ShowButton";
import type { FilterState } from "./useFilterState";

interface SheetPartProps {
  readonly state: FilterState;
  readonly drawer: Drawer;
}

/** «Φίλτρα», the sheet's opener, with the number of options ticked. The stylesheet shows it below 1024px only. */
export function SheetButton({ state, drawer }: SheetPartProps): ReactElement {
  const t = useTranslations("ds");
  const ticked = state.chips.length;
  return (
    <button type="button" className="ad-filterbtn ad-filterbar__sheetbtn" {...drawer.openerProps}>
      <Icon name="filter" />
      {t("filters")}
      <span className="ad-filterbtn__n" aria-hidden="true">
        {ticked > 0 ? String(ticked) : ""}
      </span>
    </button>
  );
}

interface SheetFacetProps {
  readonly facet: FilterFacet;
  readonly state: FilterState;
  readonly defaultOpen: boolean;
}

/** One facet as an accordion item: its name, the labels of its ticked options, then its checkboxes. */
function SheetFacet({ facet, state, defaultOpen }: SheetFacetProps): ReactElement {
  const disclosure = useDisclosure({ defaultOpen });
  const summary = state.chips
    .filter((chip) => chip.facet.id === facet.id)
    .map((chip) => chip.option.label)
    .join(", ");
  return (
    <div>
      <button type="button" className="ad-accordion__btn" {...disclosure.buttonProps}>
        {facet.label}
        <span className="ad-accordion__val">{summary}</span>
        <Icon name="chevron-down" />
      </button>
      <div className="ad-accordion__panel" {...disclosure.panelProps}>
        <FacetChecks facet={facet} state={state} />
      </div>
    </div>
  );
}

export interface FilterSheetProps extends SheetPartProps {
  /** The preview form: shown where the page puts it, not modal. */
  readonly inline: boolean;
}

/** The original tpl.filterSheet's inline style on the foot: its two buttons stay on one row. */
const FOOT_STYLE = { flexWrap: "nowrap" } as const;

export function FilterSheet({ state, drawer, inline }: FilterSheetProps): ReactElement {
  const t = useTranslations("ds");
  return (
    <DrawerFrame
      label={t("filters")}
      drawer={drawer}
      inline={inline}
      className="ad-drawer--bottom"
      head={<span className="ad-h3">{t("filters")}</span>}
    >
      <div className="ad-drawer__body">
        <div className="ad-accordion">
          {state.facets.map((facet, index) => (
            <SheetFacet key={facet.id} facet={facet} state={state} defaultOpen={index === 0} />
          ))}
        </div>
      </div>
      <div className="ad-drawer__foot ad-btnrow" style={FOOT_STYLE}>
        <Button variant="secondary" behaviour={{ onClick: () => state.clearAll(false) }}>
          {t("clearAll")}
        </Button>
        <ShowButton count={state.resultCount} block behaviour={drawer.closeButtonProps} />
      </div>
    </DrawerFrame>
  );
}
