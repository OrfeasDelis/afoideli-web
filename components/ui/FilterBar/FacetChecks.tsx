// A facet's options as checkboxes (.ad-check, as the original tpl.filterBar and tpl.filterSheet write them), each with
// the number of items it would leave. The popovers and the sheet render the same list over one filter state, so
// ticking in one ticks in the other. An option that would leave nothing is disabled, unless it is ticked, and stays in
// the list: the stylesheet greys it through .ad-check input:disabled, as the original bindFilters disables it.
import type { ReactElement } from "react";
import { isTicked, type FilterFacet } from "./filtering";
import type { FilterState } from "./useFilterState";

export interface FacetChecksProps {
  readonly facet: FilterFacet;
  readonly state: FilterState;
}

export function FacetChecks({ facet, state }: FacetChecksProps): ReactElement {
  return (
    <>
      {facet.options.map((option) => {
        const ticked = isTicked(state.selection, facet.id, option.id);
        const count = state.optionCount(facet.id, option.id);
        return (
          <label className="ad-check" key={option.id}>
            <input
              type="checkbox"
              value={option.id}
              checked={ticked}
              disabled={count === 0 && !ticked}
              onChange={(event) => state.toggle(facet, option.id, event.currentTarget.checked)}
            />
            <span className="ad-check__text">{option.label}</span>
            <span className="ad-check__n">{count}</span>
          </label>
        );
      })}
    </>
  );
}
