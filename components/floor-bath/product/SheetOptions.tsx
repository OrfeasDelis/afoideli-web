"use client";
// The sheet's finishes: one system swatch group per option group (a radiogroup with a roving tabindex, arrow keys, the
// legend repeating the choice, «Εμφάνιση όλων (n)» past eight), all holding the page's one shared selection, so a finish
// chosen in any group shows its photograph on the stage; several groups take the small chip and show four each
// (groupDisplay). The three states stay the system's swatch's: unavailable is
// struck through, dimmed, aria-disabled and reads «Μη διαθέσιμο»; unknown has a dashed outline and reads «Κατόπιν
// ερωτήματος» unless the record gives a note. One status line under the groups says which photograph is shown, or that
// the finish has none (the words of site.finishLink, as the current page's).
import { useTranslations } from "next-intl";
import type { MouseEvent, ReactElement } from "react";
import { SwatchGroup } from "@/components/ds/Swatch";
import { useFinishLink } from "@/components/site/FinishLink";
import { groupDisplay, type FinishGroup } from "./model";

export function SheetOptions({ groups }: { readonly groups: readonly FinishGroup[] }): ReactElement | null {
  const t = useTranslations("site.finishLink");
  const { link, chooseFinish } = useFinishLink();
  if (groups.length === 0) return null;
  const notice = link.notice === null ? "" : t(link.notice.kind, { finish: link.notice.finish });
  // A group reports a choice only when it changes. Choosing the finish that is already chosen must still bring its
  // photograph back after a thumbnail has shown another one: a click, or Space or Enter, on the checked radio.
  const onChosenAgain = (event: MouseEvent<HTMLDivElement>): void => {
    const checked = event.target instanceof Element ? event.target.closest('[role="radio"][aria-checked="true"]') : null;
    if (checked !== null && link.finish !== null) chooseFinish(link.finish);
  };
  return (
    <div className="fb-product-options" onClick={onChosenAgain}>
      {groups.map((group) => (
        <SwatchGroup
          key={group.legend}
          legend={group.legend}
          options={group.options}
          {...groupDisplay(groups.length, group.options.length)}
          value={link.finish}
          onValueChange={chooseFinish}
        />
      ))}
      <p className="ad-caption fb-product-status" role="status">
        {notice}
      </p>
    </div>
  );
}
