// «Εμφάνιση (n)» (tpl.filterBar's popover foot and tpl.filterSheet's sticky foot): the primary button that closes the
// popover or the sheet over the results, with the number of items the filters leave.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";
import type { ButtonBehaviour } from "@/components/ds/types";

export interface ShowButtonProps {
  /** How many items the filters leave. */
  readonly count: number;
  /** The sheet's foot gives it the rest of the row (.ad-btn--block). */
  readonly block?: boolean;
  /** What closes the popover or the sheet. */
  readonly behaviour: ButtonBehaviour;
}

export function ShowButton({ count, block, behaviour }: ShowButtonProps): ReactElement {
  const t = useTranslations("ds");
  return (
    <Button variant="primary" block={block} behaviour={behaviour}>
      {`${t("show")} `}
      <span>{`(${count})`}</span>
    </Button>
  );
}
