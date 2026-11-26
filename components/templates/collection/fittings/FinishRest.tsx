"use client";
// The finishes past the head's first twelve (sanitary ware: Itaca's 27, Enjoy's 25, App's 18), held in a list of their
// own that continues the first one's columns, hidden until «Εμφάνιση όλων (n)» shows them, as the swatch group holds
// its rest (SwatchGroup, SwatchRest): a button that opens in place, with aria-expanded and aria-controls, ending with
// the «+» the stylesheet gives a button that opens in place. The list's items are the server's; this holds only the
// open state.
import { useTranslations } from "next-intl";
import type { ReactElement, ReactNode } from "react";
import { useDisclosure } from "@/components/ui/behaviour";
import { Button } from "@/components/ui/Button";

export interface FinishRestProps {
  /** How many finishes the whole list has, for the button's words. */
  readonly count: number;
  /** The list's class, so that the rest stands in the same columns as the first ones. */
  readonly className: string;
  /** The finishes past the first ones, as list items. */
  readonly children: ReactNode;
}

export function FinishRest({ count, className, children }: FinishRestProps): ReactElement {
  const t = useTranslations("tpl.swatchGroup");
  const rest = useDisclosure();
  return (
    <>
      <ul className={`${className} fb-fit-finishes__rest`} {...rest.panelProps}>
        {children}
      </ul>
      <Button variant="ghost" className="fb-fit-finishes__more" behaviour={rest.buttonProps}>
        {t("showAll", { count: String(count) })}
      </Button>
    </>
  );
}
