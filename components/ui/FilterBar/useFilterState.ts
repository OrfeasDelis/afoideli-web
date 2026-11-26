"use client";
// The filter state of one listing (after the original bindFilters' apply): the ticked options and everything the
// FilterBar's views read from them: the facets offered, the items left, each option's count and the chips. A control
// that hides itself once it acts (a chip, «Καθαρισμός φίλτρων» in the list head or the empty state) sends focus to the
// result count, which then takes tabindex="-1", as the original prepares it after a chip: focus is never lost
// (design-system/vendor/30-accessibility.md). A popover's «Επαναφορά» and the sheet's clear button stay where they
// are, and so does focus.
import { useMemo, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import {
  NO_SELECTION,
  offeredFacets,
  optionCount,
  selectedOptions,
  selectionFor,
  visibleIds,
  withOption,
  withoutFacet,
  type FilterEntry,
  type FilterFacet,
  type FilterSelection,
  type SelectedOption,
} from "./filtering";

/** What the FilterBar's views read and do. */
export interface FilterState {
  /** The facets offered: those of which the listing holds two values or more, in the order given. */
  readonly facets: readonly FilterFacet[];
  readonly selection: FilterSelection;
  /** The ids of the items the selection leaves. */
  readonly visible: ReadonlySet<string>;
  /** How many items the selection leaves. */
  readonly resultCount: number;
  /** The ticked options, one chip each, in the facets' order. */
  readonly chips: readonly SelectedOption[];
  /** Whether the result count takes focus (tabindex="-1"), once a control that hid itself has sent focus there. */
  readonly countFocusable: boolean;
  /** How many items the option would leave, given the other facets. */
  optionCount(facetId: string, optionId: string): number;
  toggle(facet: FilterFacet, optionId: string, ticked: boolean): void;
  /** Unticks the facet's options, as its popover's «Επαναφορά» does. */
  clearFacet(facetId: string): void;
  /** Unticks one option, as its chip does, and sends focus to the result count. */
  remove(facet: FilterFacet, optionId: string): void;
  /** Unticks everything; with `focusCount`, sends focus to the result count, for a control that hides itself. */
  clearAll(focusCount: boolean): void;
}

export interface FilterStateOptions {
  readonly facets: readonly FilterFacet[];
  readonly entries: readonly FilterEntry[];
  /** The result count's element, which takes focus from a control that hid itself. */
  readonly countRef: RefObject<HTMLElement | null>;
  /** The options ticked on first render; a page gives none. */
  readonly defaultSelection?: FilterSelection;
}

export function useFilterState({ facets, entries, countRef, defaultSelection = NO_SELECTION }: FilterStateOptions): FilterState {
  const offered = useMemo(() => offeredFacets(facets, entries), [facets, entries]);
  const [selection, setSelection] = useState<FilterSelection>(() => selectionFor(defaultSelection, offered));
  const [countFocusable, setCountFocusable] = useState(false);
  const visible = useMemo(() => visibleIds(entries, selection), [entries, selection]);

  // The control that acted is gone from the page after this update, so the count takes focus once it is rendered.
  const selectAndFocusCount = (next: FilterSelection): void => {
    flushSync(() => {
      setSelection(next);
      setCountFocusable(true);
    });
    countRef.current?.focus();
  };

  return {
    facets: offered,
    selection,
    visible,
    resultCount: visible.size,
    chips: selectedOptions(selection, offered),
    countFocusable,
    optionCount: (facetId, optionId) => optionCount(entries, selection, facetId, optionId),
    toggle: (facet, optionId, ticked) => setSelection((current) => withOption(current, facet, optionId, ticked)),
    clearFacet: (facetId) => setSelection((current) => withoutFacet(current, facetId)),
    remove: (facet, optionId) => selectAndFocusCount(withOption(selection, facet, optionId, false)),
    clearAll: (focusCount) => (focusCount ? selectAndFocusCount(NO_SELECTION) : setSelection(NO_SELECTION)),
  };
}
