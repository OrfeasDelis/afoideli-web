// The honest empty result, as the original FilterBar README asks (.ad-empty): when nothing matches, say so, offer
// «Καθαρισμός φίλτρων» and a human route, a showroom visit; never a blank grid. The original's paragraph is left out:
// it claims a service the business has not confirmed (messages/register.json, emptyBody). The clear button is hidden
// while nothing is ticked, as the original bindFilters hides every clear button outside the sheet.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/Button";
import type { FilterState } from "./useFilterState";

export interface EmptyStateProps {
  readonly state: FilterState;
  /** «Καμία συλλογή δεν ταιριάζει με αυτά τα φίλτρα.», in the words of what the listing holds. */
  readonly title: string;
  /** The showroom visit's address, Contact with the showroom request; without it the link is left out. */
  readonly visitHref?: string;
}

export function EmptyState({ state, title, visitHref }: EmptyStateProps): ReactElement {
  const t = useTranslations("ds");
  return (
    <div className="ad-empty" hidden={state.resultCount !== 0} style={{ marginTop: "24px" }}>
      <h3 className="ad-h3">{title}</h3>
      <div className="ad-btnrow">
        <Button variant="secondary" hidden={state.chips.length === 0} behaviour={{ onClick: () => state.clearAll(true) }}>
          {t("clearAll")}
        </Button>
        {visitHref !== undefined && (
          <Button variant="ghost" icon="calendar" href={visitHref}>
            {t("visit")}
          </Button>
        )}
      </div>
    </div>
  );
}
