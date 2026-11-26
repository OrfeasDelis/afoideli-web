// One facet of the bar (tpl.filterBar: .ad-filter): its button, which shows how many of its options are ticked and
// carries aria-expanded and aria-controls, and its popover of checkboxes (role="group", named by the facet), with
// «Επαναφορά» for the facet and «Εμφάνιση (n)». The facets share one popover group (usePopoverGroup): one open at a
// time; Escape, a click outside and «Εμφάνιση» close it, and focus goes back to its button.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { PopoverGroup } from "@/components/ui/behaviour";
import { Icon } from "@/components/ui/Icon";
import { FacetChecks } from "./FacetChecks";
import type { FilterFacet } from "./filtering";
import { ShowButton } from "./ShowButton";
import type { FilterState } from "./useFilterState";

export interface FacetPopoverProps {
  readonly facet: FilterFacet;
  readonly state: FilterState;
  readonly popovers: PopoverGroup;
}

export function FacetPopover({ facet, state, popovers }: FacetPopoverProps): ReactElement {
  const t = useTranslations("ds");
  const ticked = state.selection[facet.id]?.length ?? 0;
  return (
    <div className="ad-filter">
      <button type="button" className="ad-filterbtn" {...popovers.buttonProps(facet.id)}>
        {facet.label}
        <span className="ad-filterbtn__n" aria-hidden="true">
          {ticked > 0 ? String(ticked) : ""}
        </span>
        <Icon name="chevron-down" />
      </button>
      <div className="ad-popover" role="group" aria-label={facet.label} {...popovers.popoverProps(facet.id)}>
        <FacetChecks facet={facet} state={state} />
        <div className="ad-popover__foot">
          <button type="button" className="ad-clear" onClick={() => state.clearFacet(facet.id)}>
            {t("reset")}
          </button>
          <ShowButton count={state.resultCount} behaviour={{ onClick: popovers.close }} />
        </div>
      </div>
    </div>
  );
}
