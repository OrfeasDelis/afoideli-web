// A group's products past its first eight, by the owner's decision, as the listings fold their groups (GroupedGrids):
// «Εμφάνιση όλων (n)», naming every product of the group, as the summary of a native disclosure that opens in place
// without scripts. The browser opens it by itself for a link to a product inside it and for a search in the page. The
// summary is the swatch group's ghost button and wording, ending with «+», turned to × while open: the stylesheet's
// mark for a button that opens in place. Kept in the page's order: the first cells, the summary, the rest.
import { useTranslations } from "next-intl";
import type { ReactElement, ReactNode } from "react";
import { GROUP_FIRST } from "@/components/ui/FilterBar/group-first";

/** The first GROUP_FIRST items, and the rest that «Εμφάνιση όλων» holds. */
export function firstOf<T>(items: readonly T[]): { readonly first: readonly T[]; readonly rest: readonly T[] } {
  return { first: items.slice(0, GROUP_FIRST), rest: items.slice(GROUP_FIRST) };
}

export interface ShowAllRestProps {
  /** How many products the group has, for the summary's words. */
  readonly count: number;
  /** The rest, drawn as the first ones are. */
  readonly children: ReactNode;
}

export function ShowAllRest({ count, children }: ShowAllRestProps): ReactElement {
  const t = useTranslations("tpl.swatchGroup");
  return (
    <details className="fb-rest">
      <summary className="ad-btn ad-btn--ghost fb-rest__summary">{t("showAll", { count: String(count) })}</summary>
      {children}
    </details>
  );
}
