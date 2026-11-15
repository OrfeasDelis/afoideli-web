"use client";
// The search field with its picks (SearchPicks in the system's _ds_nav.js), used in the header and, below 1050px, at the top
// of the menu panel. It is a combobox (CLAUDE.md section 6): Arrow Down and Up move through the picks (aria-activedescendant,
// focus stays in the field), Enter opens the active pick or the first, Escape clears the query and, with the field already
// empty, calls onEscape (the header closes its field; the panel leaves it, so Escape bubbles and closes the panel). The
// number of picks is announced politely. There is no results page yet: Enter with no pick does nothing.
import { useTranslations } from "next-intl";
import { useId, useMemo, useState, type KeyboardEvent, type MouseEvent, type ReactElement, type Ref } from "react";
import { prepareSearchIndex, type SearchEntry, type SearchKind } from "@/components/ds/Search/search-index";
import { findPicks, MIN_QUERY_LENGTH, nextActive } from "./search-picks";

export interface SearchPicksProps {
  /** The field's id; the picks' ids derive from it. */
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Opens a pick: by Enter, or by a plain click on it. */
  readonly onOpen: (entry: SearchEntry) => void;
  /** Called by Escape in an empty field; without it Escape is left to the layer around the field. */
  readonly onEscape?: () => void;
  readonly index: readonly SearchEntry[];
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

export function SearchPicks({ id, value, onChange, onOpen, onEscape, index, label, placeholder, light = false, inputRef }: SearchPicksProps): ReactElement {
  const t = useTranslations("site.shell");
  const listId = `${id}-picks`;
  const instance = useId();
  const prepared = useMemo(() => prepareSearchIndex(index), [index]);
  const picks = useMemo(() => findPicks(prepared, value), [prepared, value]);
  const [active, setActive] = useState(-1);
  const asking = value.trim().length >= MIN_QUERY_LENGTH;
  const optionId = (position: number): string => `${instance}-option-${position}`;
  const activeId = active >= 0 && active < picks.length ? optionId(active) : undefined;

  const change = (next: string): void => {
    setActive(-1);
    onChange(next);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (picks.length === 0) return;
      event.preventDefault();
      setActive((current) => nextActive(current, event.key as "ArrowDown" | "ArrowUp", picks.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const pick = picks[active >= 0 ? active : 0];
      if (pick !== undefined) onOpen(pick);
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
  const status = asking ? (picks.length > 0 ? t("searchResults", { count: picks.length }) : t("searchNone")) : "";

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
        aria-expanded={picks.length > 0}
        aria-controls={picks.length > 0 ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        onChange={(event) => change(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {picks.length > 0 ? (
        <div className="header-picks" id={listId} role="listbox" aria-label={label}>
          {picks.map((pick, position) => (
            <a
              key={`${pick.kind} ${pick.href} ${pick.name}`}
              id={optionId(position)}
              role="option"
              aria-selected={position === active}
              tabIndex={-1}
              href={pick.href}
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                onOpen(pick);
              }}
            >
              <span>{pick.name}</span>
              <small>{kindLine(t(KIND_KEYS[pick.kind]), pick.meta)}</small>
            </a>
          ))}
        </div>
      ) : null}
      <p className="sr-only" role="status">
        {status}
      </p>
    </div>
  );
}
