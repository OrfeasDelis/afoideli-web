"use client";
// The listing's grid, with the cards of the items the filters leave out hidden. As in the original bindFilters, each
// item of the rendered listing gets the hidden attribute, which the stylesheet hides (.ad-page [hidden]). The cards
// are the page's own server markup, which FilterBar places in the grid in the sorted order, one keyed slot per item,
// so that React moves them when the order changes. React never writes hidden on them, so after each render this sets
// it on the grid's children, the nth child being the nth item's card. A card that renders more or less than one
// element would hide the wrong ones, so the grid's children are counted first.
import { useLayoutEffect, useRef, type RefObject } from "react";
import type { FilterEntry } from "./filtering";

export function useHiddenCards(items: readonly FilterEntry[], visible: ReadonlySet<string>): RefObject<HTMLDivElement | null> {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const cards = grid.current?.children;
    if (cards === undefined) return;
    if (cards.length !== items.length) {
      const listing = `${items.length} item${items.length === 1 ? "" : "s"}`;
      throw new Error(`Each item's card must render one element: the grid holds ${cards.length} elements, the listing ${listing}`);
    }
    items.forEach((item, index) => cards.item(index)?.toggleAttribute("hidden", !visible.has(item.id)));
  }, [items, visible]);
  return grid;
}
