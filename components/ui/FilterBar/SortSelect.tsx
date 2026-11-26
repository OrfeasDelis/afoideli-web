// The sort (tpl.filterBar: .ad-select.ad-filterbar__sort): «Ταξινόμηση: Προτεινόμενα», the listing's own order, or
// «Ταξινόμηση: Αλφαβητικά (Α–Ω)»; never price or popularity, which the content rules forbid. A native select, labelled
// for assistive technology; the browser holds its value, and the first option is the one a page loads with.
import { useTranslations } from "next-intl";
import { useId, type ReactElement } from "react";
import { Icon } from "@/components/ui/Icon";
import type { SortOrder } from "./filtering";

export interface SortSelectProps {
  readonly onChange: (order: SortOrder) => void;
}

export function SortSelect({ onChange }: SortSelectProps): ReactElement {
  const t = useTranslations("ds");
  const id = useId();
  return (
    <div className="ad-select ad-filterbar__sort">
      <label className="ad-sr" htmlFor={id}>
        {t("sort")}
      </label>
      <select id={id} onChange={(event) => onChange(event.currentTarget.value === "az" ? "az" : "recommended")}>
        <option value="rec">{`${t("sort")}: ${t("sortRec")}`}</option>
        <option value="az">{`${t("sort")}: ${t("sortAZ")}`}</option>
      </select>
      <Icon name="chevron-down" />
    </div>
  );
}
