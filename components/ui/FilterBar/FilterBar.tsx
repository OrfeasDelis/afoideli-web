"use client";
// FilterBar: the filters of a catalogue listing, after the original (design-system/vendor/components/FilterBar, and
// tpl.filterBar, tpl.filterSheet and bindFilters in its bundle.js). They work in the browser over the listing already
// rendered. A popover per facet on desktop and one bottom sheet on phones, over one filter state; OR inside a facet and
// AND across facets; per-option counts, options that would leave nothing disabled but visible; a chip per ticked
// option; «Καθαρισμός φίλτρων»; the result count in a polite role="status" line; the sort, «Προτεινόμενα» or A–Z; and
// the empty state. A facet is offered only when the listing holds at least two of its values. Filters keep no state in
// the address: every page loads with nothing ticked and the listing's own order.
//
// The API is the listing: each item's card, rendered by the page (a server CollectionCard or ModelCard), the option ids
// it holds for each facet, and its name for A–Z; the items arrive in the recommended order, the content's own. The
// component places the cards in the grid and hides those the filters leave out (useHiddenCards); the page gives the
// words that depend on what the listing holds: the count's unit and the empty state's title.
import { useLocale } from "next-intl";
import { Fragment, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import { useDrawer, usePopoverGroup } from "@/components/ui/behaviour";
import { EmptyState } from "./EmptyState";
import { FacetPopover } from "./FacetPopover";
import {
  checkListing,
  sortEntries,
  type FilterEntry,
  type FilterFacet,
  type FilterSelection,
  type SortOrder,
} from "./filtering";
import { FilterSheet, SheetButton } from "./FilterSheet";
import { GroupedGrids, GroupNav, type FilterGroup } from "./GroupedGrids";
import { ListHead, type CountUnit } from "./ListHead";
import { SortSelect } from "./SortSelect";
import { useFilterState } from "./useFilterState";
import { useHiddenCards } from "./useHiddenCards";

/** One item of the listing: what the filters read of it, and its card. */
export interface FilterItem extends FilterEntry {
  /** The item's card as the page renders it, such as a CollectionCard: exactly one element. */
  readonly card: ReactNode;
  /**
   * The group the item sits in, when the listing shows its cards in titled sections (GroupedGrids): either every item
   * has one or none does. The site's addition to the original FilterBar; without groups the listing is one grid.
   */
  readonly group?: FilterGroup;
}

export interface FilterBarProps {
  /**
   * The facets the page builds from the listing's records, with their options. A facet of which the items hold fewer
   * than two values is left out.
   */
  readonly facets: readonly FilterFacet[];
  /** The listing, in the recommended order. */
  readonly items: readonly FilterItem[];
  /** The grid for the cards: 4:5 collection cards, or 1:1 model cards. */
  readonly grid: "collections" | "models";
  /** The result count's unit, singular and plural, in the page's language. */
  readonly countUnit: CountUnit;
  /** The empty state's title, in the page's language. */
  readonly emptyTitle: string;
  /** The showroom visit the empty state offers (Contact with the showroom request); without it the link is left out. */
  readonly visitHref?: string;
  /** A grouped listing only: the page index above the filters, linking to the groups that have cards showing (GroupNav). */
  readonly groupNav?: boolean;
  /** Preview only: the sheet shown inline (the original's inlineSheet). */
  readonly inlineSheet?: boolean;
  /** Preview only: the sheet open on first render (the original's sheetOpen). */
  readonly sheetOpen?: boolean;
  /**
   * Preview only: the options ticked on first render, as the FilterBar preview shows its applied and empty listings;
   * each must be an option of an offered facet. The cards they leave out are hidden once the page has loaded.
   */
  readonly defaultSelection?: FilterSelection;
}

export function FilterBar({
  facets,
  items,
  grid,
  countUnit,
  emptyTitle,
  visitHref,
  groupNav = false,
  inlineSheet = false,
  sheetOpen = false,
  defaultSelection,
}: FilterBarProps): ReactElement {
  checkListing(facets, items);
  const locale = useLocale();
  const countRef = useRef<HTMLParagraphElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const state = useFilterState({ facets, entries: items, countRef, defaultSelection });
  const popovers = usePopoverGroup();
  // A sheet still open when the page grows to 1024px closes onto the toolbar, whose «Φίλτρα» is no longer displayed.
  const sheet = useDrawer({ inline: inlineSheet, defaultOpen: sheetOpen, fallbackFocus: toolbarRef });
  const [order, setOrder] = useState<SortOrder>("recommended");
  const collator = useMemo(() => new Intl.Collator(locale, { sensitivity: "base" }), [locale]);
  const sorted = useMemo(() => sortEntries(items, order, collator), [items, order, collator]);
  const grouped = items.some((item) => item.group !== undefined);
  const gridRef = useHiddenCards(grouped ? [] : sorted, state.visible);
  const filtered = state.facets.length > 0;
  return (
    <>
      {grouped && groupNav ? <GroupNav items={sorted} visible={state.visible} /> : null}
      <div ref={toolbarRef} className="ad-filterbar">
        {filtered && <SheetButton state={state} drawer={sheet} />}
        {filtered && (
          <div className="ad-filterbar__facets">
            {state.facets.map((facet) => (
              <FacetPopover key={facet.id} facet={facet} state={state} popovers={popovers} />
            ))}
          </div>
        )}
        <SortSelect onChange={setOrder} />
      </div>
      <ListHead state={state} countUnit={countUnit} countRef={countRef} />
      {filtered && <FilterSheet state={state} drawer={sheet} inline={inlineSheet} />}
      {grouped ? (
        <div style={{ marginTop: "24px" }}>
          <GroupedGrids items={sorted} visible={state.visible} grid={grid} countUnit={countUnit} />
        </div>
      ) : (
        <div ref={gridRef} className={`ad-grid ad-grid--${grid}`} style={{ marginTop: "24px" }}>
          {sorted.map((item) => (
            <Fragment key={item.id}>{item.card}</Fragment>
          ))}
        </div>
      )}
      <EmptyState state={state} title={emptyTitle} visitHref={visitHref} />
    </>
  );
}
