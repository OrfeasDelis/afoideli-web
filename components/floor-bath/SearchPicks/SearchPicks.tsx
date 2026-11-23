"use client";
// The search field with its picks (SearchPicks in the system's _ds_nav.js), used in the header and, below 1050px, at the top
// of the menu panel. It is a combobox (CLAUDE.md section 6): Arrow Down and Up move through the options (aria-activedescendant,
// focus stays in the field), Enter opens the active option, Escape clears the query and, with the field already empty, calls
// onEscape (the header closes its field; the panel leaves it, so Escape bubbles and closes the panel). The number of matches
// is announced politely.
// Wave 8 (RD-02, CD-02, BR-09): the field is given the search document's address, not the list itself, and loads it the
// first time it is focused or typed in (use-search-document.ts). Wave 8 (BR-02): the count announced is the true count of
// matches; a query that finds nothing says so on screen, in the line that announces it; when there are more matches than
// picks, a last option, «Δείτε όλα τα αποτελέσματα» with the count, opens the results page with every match; if the
// document cannot be loaded, that option is the only one. Wave 9 (the owner's answer of 2026-11-23, «Open the results
// page»): Enter with no option chosen opens the results page with what was typed, in the page's language (the address the
// frame gives), which matches on the server whether or not the document has reached the field (search-picks.ts, enterHref).
import { useTranslations } from "next-intl";
import { useId, useMemo, useState, type KeyboardEvent, type MouseEvent, type ReactElement, type Ref } from "react";
import type { SearchKind } from "@/lib/search/document";
import { prepareSearch } from "@/lib/search/match";
import { enterHref, findPicks, isAsking, nextActive, optionHref, pickOptions, type PickState, type SearchAddresses } from "./search-picks";
import { useSearchDocument } from "./use-search-document";

export interface SearchPicksProps {
  /** The field's id; the picks' ids derive from it. */
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Opens an address, a pick's page or the results page: by Enter, or by a plain click on an option. */
  readonly onOpen: (href: string) => void;
  /** Called by Escape in an empty field; without it Escape is left to the layer around the field. */
  readonly onEscape?: () => void;
  /** The search document's address, loaded when the field is first used, and the results page's. */
  readonly addresses: SearchAddresses;
  /** The field's visible-to-assistive-technology label. */
  readonly label: string;
  readonly placeholder?: string;
  /** Paper-coloured text, for the header over a photograph. */
  readonly light?: boolean;
  readonly inputRef?: Ref<HTMLInputElement>;
}

const KIND_KEYS = { brand: "kindBrand", collection: "kindCollection", product: "kindProduct" } as const satisfies Record<SearchKind, string>;

/** The line under a pick: its kind, then its own line, which a brand's repeats the kind («Brand · Brand») and is then left out. */
const kindLine = (kind: string, meta: string): string => (meta === "" || meta === kind ? kind : `${kind} · ${meta}`);

const isPlainClick = (event: MouseEvent): boolean => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export function SearchPicks({ id, value, onChange, onOpen, onEscape, addresses, label, placeholder, light = false, inputRef }: SearchPicksProps): ReactElement {
  const t = useTranslations("site.shell");
  const listId = `${id}-picks`;
  const instance = useId();
  const { load, want } = useSearchDocument(addresses.index);
  const document = load.status === "ready" ? load.document : null;
  const prepared = useMemo(() => (document === null ? null : prepareSearch(document)), [document]);
  const state: PickState = useMemo(
    () => (prepared === null ? { status: load.status === "ready" ? "idle" : load.status, answer: null } : { status: "ready", answer: findPicks(prepared, value) }),
    [prepared, load.status, value],
  );
  const options = pickOptions(state, value, addresses.results);
  const [active, setActive] = useState(-1);
  const asking = isAsking(value);
  const optionId = (position: number): string => `${instance}-option-${position}`;
  const activeId = active >= 0 && active < options.length ? optionId(active) : undefined;

  const change = (next: string): void => {
    want();
    setActive(-1);
    onChange(next);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (options.length === 0) return;
      event.preventDefault();
      setActive((current) => nextActive(current, event.key as "ArrowDown" | "ArrowUp", options.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const href = enterHref(options, active, value, addresses.results);
      if (href !== null) onOpen(href);
    } else if (event.key === "Escape") {
      if (value !== "") {
        event.preventDefault();
        change("");
      } else if (onEscape !== undefined) {
        event.preventDefault();
        onEscape();
      }
    }
  };
  const none = asking && state.status === "ready" && state.answer.total === 0;
  const status = asking && state.status === "ready" ? (none ? t("searchNone") : t("searchResults", { count: state.answer.total })) : "";

  return (
    <div className={light ? "header-search-field is-light" : "header-search-field"}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        type="search"
        role="combobox"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        aria-expanded={options.length > 0}
        aria-controls={options.length > 0 ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        onFocus={want}
        onChange={(event) => change(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {options.length > 0 ? (
        <div className="header-picks" id={listId} role="listbox" aria-label={label}>
          {options.map((option, position) => (
            <a
              key={option.kind === "pick" ? `${option.entry.kind} ${option.entry.href} ${option.entry.name}` : "all"}
              id={optionId(position)}
              role="option"
              aria-selected={position === active}
              tabIndex={-1}
              href={optionHref(option)}
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                onOpen(optionHref(option));
              }}
            >
              {option.kind === "pick" ? (
                <>
                  <span>{option.entry.name}</span>
                  <small>{kindLine(t(KIND_KEYS[option.entry.kind]), option.entry.meta)}</small>
                </>
              ) : (
                <>
                  <span>{t("searchAll")}</span> {option.total === null ? null : <small>{option.total}</small>}
                </>
              )}
            </a>
          ))}
        </div>
      ) : null}
      <p className={none ? "header-picks fb-search-none" : "sr-only"} role="status">
        {status}
      </p>
    </div>
  );
}
