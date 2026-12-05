"use client";
// The sheet's finishes: one swatch group per option group (a radiogroup with a roving tabindex, arrow keys, the legend
// repeating the choice, «Εμφάνιση όλων (n)» past eight), all holding the page's one shared selection, so a finish
// chosen in any group shows its photograph on the stage; several groups take the small chip and show four each
// (groupDisplay). The three states stay the swatch's: unavailable is struck through, dimmed, aria-disabled and reads
// «Μη διαθέσιμο»; unknown has a dashed outline and reads «Κατόπιν ερωτήματος» unless the record gives a note. One
// status line under the finish groups says which photograph is shown, or that the finish has none (the words of
// site.finishLink).
//
// After it, the articles sold separately that the product takes (a handle, a rosette: `separate`, the owner's decision
// of 2026-12-05), one swatch group per group of the record, drawn as the finishes' groups are and counted with them for
// the chips' size, but each holding its own choice: nothing chosen at first, since the product comes with its own part;
// a choice there never changes the chosen finish, the stage or the status line, and a finish chosen never changes it.
import { useTranslations } from "next-intl";
import { useRef, type MouseEvent, type ReactElement } from "react";
import { SwatchGroup } from "@/components/ui/Swatch";
import { useFinishLink } from "@/components/site/FinishLink";
import { groupDisplay, type FinishGroup } from "./model";

export interface SheetOptionsProps {
  /** The finishes' groups, which share the page's selection. */
  readonly groups: readonly FinishGroup[];
  /** The groups of articles sold separately, each with a choice of its own; none by default. */
  readonly separate?: readonly FinishGroup[];
}

/** Whether a radio stands before the status line, among the finishes' groups; there is none without a finish group. */
function beforeStatus(radio: Element, status: Element | null): boolean {
  return status !== null && (radio.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

export function SheetOptions({ groups, separate = [] }: SheetOptionsProps): ReactElement | null {
  const t = useTranslations("site.finishLink");
  const { link, chooseFinish } = useFinishLink();
  const status = useRef<HTMLParagraphElement>(null);
  if (groups.length === 0 && separate.length === 0) return null;
  const count = groups.length + separate.length;
  const notice = link.notice === null ? "" : t(link.notice.kind, { finish: link.notice.finish });
  // A group reports a choice only when it changes. Choosing the finish that is already chosen must still bring its
  // photograph back after a thumbnail has shown another one: a click, or Space or Enter, on the checked radio of a
  // finish group, which stands before the status line; an article's, after it, is its own group's choice.
  const onChosenAgain = (event: MouseEvent<HTMLDivElement>): void => {
    const checked = event.target instanceof Element ? event.target.closest('[role="radio"][aria-checked="true"]') : null;
    if (checked !== null && link.finish !== null && beforeStatus(checked, status.current)) chooseFinish(link.finish);
  };
  return (
    <div className="fb-product-options" onClick={onChosenAgain}>
      {groups.map((group) => (
        <SwatchGroup
          key={group.legend}
          legend={group.legend}
          options={group.options}
          {...groupDisplay(count, group.options.length)}
          value={link.finish}
          onValueChange={chooseFinish}
        />
      ))}
      {groups.length === 0 ? null : (
        <p ref={status} className="ad-caption fb-product-status" role="status">
          {notice}
        </p>
      )}
      {separate.map((group) => (
        <SwatchGroup key={`separate ${group.legend}`} legend={group.legend} options={group.options} {...groupDisplay(count, group.options.length)} defaultValue={null} />
      ))}
    </div>
  );
}
