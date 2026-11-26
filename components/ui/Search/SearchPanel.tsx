"use client";
// The search combobox, after the original bindSearch (design-system/vendor/components/bundle.js) and the keyboard table
// of design-system/vendor/30-accessibility.md: type to search the index the view gives (getSearchIndex),
// accent-insensitive; ↓ and ↑ move through the results, wrapping at both ends; Enter opens the active result; Escape
// clears the query, and the clear button clears it and gives the field focus. A query is an Escape layer only while
// the panel is shown, so inside the search drawer the first Escape clears it and the next closes the drawer. The
// results and the announced count follow from the query on every render, so the server renders them too for a query
// the gallery's previews start with. Only the component gallery draws this panel.
//
// Two defects of bindSearch are fixed: from no active result, ↑ goes to the last result (the original's arithmetic
// goes to the one before it), and a new query clears the active result and aria-activedescendant with it (the
// original leaves the attribute naming an option of the old results).
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactElement, type RefObject } from "react";
import { useEscapeLayer } from "@/components/ui/behaviour";
import { findEntries, groupEntries, prepareSearchIndex, type SearchEntry } from "./search-index";
import { queryTokens } from "./search-text";
import { SearchPanelView } from "./SearchPanelView";
import { optionId } from "./SearchResults";

export interface SearchPanelProps {
  /** The search index in the page's language: brands, collections and products (getSearchIndex). */
  readonly index: readonly SearchEntry[];
  /** The enquiry the no-results line offers, «ρωτήστε έναν σύμβουλο»: Contact with an information request. */
  readonly adviserHref: string;
  /** The query the field starts with. Pages start empty; the previews show results this way. */
  readonly defaultQuery?: string;
  /** Whether the panel is shown: the search drawer passes its open state. A standalone panel is always shown. */
  readonly shown?: boolean;
  /** The field, for the drawer that moves focus to it when it opens. */
  readonly inputRef?: RefObject<HTMLInputElement | null>;
}

interface SearchState {
  readonly query: string;
  /** The position of the active result, or -1 for none. */
  readonly active: number;
}

/** The result after `active` in the direction of the arrow, wrapping at both ends; from none, the first or the last. */
export function nextActive(active: number, step: 1 | -1, count: number): number {
  if (count === 0) return -1;
  if (active < 0) return step > 0 ? 0 : count - 1;
  return (active + step + count) % count;
}

/** Keeps the active result in sight inside the results' scroll box, as bindSearch does. */
function useActiveInView(id: string | null): void {
  useEffect(() => {
    if (id === null) return;
    const option = document.getElementById(id);
    // jsdom has no scrollIntoView.
    if (option !== null && typeof option.scrollIntoView === "function") option.scrollIntoView({ block: "nearest" });
  }, [id]);
}

export function SearchPanel({ index, adviserHref, defaultQuery = "", shown = true, inputRef }: SearchPanelProps): ReactElement {
  const fieldId = useId();
  const box = useRef<HTMLDivElement>(null);
  const ownField = useRef<HTMLInputElement>(null);
  const field = inputRef ?? ownField;
  const prepared = useMemo(() => prepareSearchIndex(index), [index]);
  const [{ query, active }, setState] = useState<SearchState>({ query: defaultQuery, active: -1 });
  const tokens = queryTokens(query);
  const found = findEntries(prepared, tokens);
  const groups = groupEntries(found);
  const count = found.length;
  const activeId = active >= 0 ? optionId(fieldId, active) : null;
  const clear = (): void => setState({ query: "", active: -1 });

  useEscapeLayer({ active: shown && query !== "", ref: box, onEscape: clear });
  useActiveInView(activeId);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setState((state) => ({ ...state, active: nextActive(state.active, step, count) }));
    } else if (event.key === "Enter" && activeId !== null) {
      event.preventDefault();
      document.getElementById(activeId)?.click();
    }
  };

  return (
    <SearchPanelView
      boxRef={box}
      fieldRef={field}
      fieldId={fieldId}
      query={query}
      tokens={tokens}
      groups={groups}
      active={active}
      count={count}
      adviserHref={adviserHref}
      onQuery={(next) => setState({ query: next, active: -1 })}
      onKeyDown={onKeyDown}
      onClear={() => {
        clear();
        field.current?.focus();
      }}
    />
  );
}
