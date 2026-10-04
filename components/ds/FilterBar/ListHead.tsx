// The line under the bar (tpl.filterBar: .ad-listhead): the result count, a polite role="status" line («5 συλλογές»),
// one chip per ticked option, each removing itself (its name: «Αφαίρεση φίλτρου: Kronos»), and «Καθαρισμός φίλτρων»,
// hidden while nothing is ticked. The count's unit comes from the page, which knows what the listing holds.
import { useTranslations } from "next-intl";
import type { ReactElement, RefObject } from "react";
import { Icon } from "@/components/ds/Icon";
import type { FilterState } from "./useFilterState";

/** The unit of the result count in the page's language: «συλλογή» for one, «συλλογές» for any other number. */
export interface CountUnit {
  readonly one: string;
  readonly other: string;
}

export interface ListHeadProps {
  readonly state: FilterState;
  readonly countUnit: CountUnit;
  /** The result count's element: focus goes there from a control that hid itself (useFilterState). */
  readonly countRef: RefObject<HTMLParagraphElement | null>;
}

export function ListHead({ state, countUnit, countRef }: ListHeadProps): ReactElement {
  const t = useTranslations("ds");
  const { resultCount, chips, countFocusable } = state;
  return (
    <div className="ad-listhead" style={{ marginTop: "16px" }}>
      <p
        className="ad-resultcount"
        role="status"
        aria-live="polite"
        ref={countRef}
        tabIndex={countFocusable ? -1 : undefined}
      >
        <strong>{resultCount}</strong>
        {` ${resultCount === 1 ? countUnit.one : countUnit.other}`}
      </p>
      <div className="ad-chiprow">
        {chips.map(({ facet, option }) => (
          <button
            key={`${facet.id}:${option.id}`}
            type="button"
            className="ad-chip"
            aria-label={`${t("removeFilter")}: ${option.label}`}
            onClick={() => state.remove(facet, option.id)}
          >
            {option.label}
            <Icon name="close" />
          </button>
        ))}
      </div>
      <button type="button" className="ad-clear" hidden={chips.length === 0} onClick={() => state.clearAll(true)}>
        {t("clearAll")}
      </button>
    </div>
  );
}
