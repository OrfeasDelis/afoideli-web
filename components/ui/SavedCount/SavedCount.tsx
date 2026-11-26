"use client";
// The saved list's count, which updates everywhere at once, as the original Shortlist README asks (the original
// bundle.js's store.emit writes every [data-ad-count]). A header writes it as the badge on its saved-list button
// (.ad-count, which the stylesheet hides at data-count="0") and the saved-list drawer in its title,
// «Λίστα επιλογών (2)». Its state is data-count and its text. The server and hydration render 0: the list is read
// after the page loads.
import type { ReactElement } from "react";
import { useSavedList } from "@/components/ui/behaviour";

export interface SavedCountProps {
  /** ad-count for the header's badge; none in the drawer's title, as tpl.shortlistDrawer writes it. */
  readonly className?: string;
}

export function SavedCount({ className }: SavedCountProps): ReactElement {
  const { count } = useSavedList();
  return (
    <span className={className} data-count={count}>
      {count}
    </span>
  );
}
