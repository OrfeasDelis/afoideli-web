"use client";
// The system's swatch group with its choice held by the page's FinishLinkProvider (SITE_PLAN.md 3.6, item 13), and the
// status line under it. The line is a role="status" paragraph that is on the page from the start, so a screen reader
// announces its text when it changes: it names the finish whose photograph is shown, or says that the finish has none
// and the image stays as it is. That is the cue that is not colour.
import { useTranslations } from "next-intl";
import type { MouseEvent, ReactElement } from "react";
import { SwatchGroup, type SwatchGroupFields } from "@/components/ds/Swatch";
import { useFinishLink } from "./FinishLink";

export type LinkedFinishesProps = Omit<SwatchGroupFields, "defaultValue">;

export function LinkedFinishes({ legend, options, size, max }: LinkedFinishesProps): ReactElement | null {
  const t = useTranslations("site.finishLink");
  const { link, chooseFinish } = useFinishLink();
  if (options.length === 0) return null;
  const notice = link.notice === null ? "" : t(link.notice.kind, { finish: link.notice.finish });
  // The group reports a choice only when it changes. Choosing the finish that is already chosen must still bring its
  // photograph back, after a thumbnail has shown another one: a click, or Space or Enter, on the checked radio.
  const onChosenAgain = (event: MouseEvent<HTMLDivElement>): void => {
    const checked = event.target instanceof Element ? event.target.closest('[role="radio"][aria-checked="true"]') : null;
    if (checked !== null && link.finish !== null) chooseFinish(link.finish);
  };
  return (
    <div className="ad-stack" onClick={onChosenAgain}>
      <SwatchGroup legend={legend} options={options} size={size} max={max} value={link.finish} onValueChange={chooseFinish} />
      <p className="ad-caption" role="status">
        {notice}
      </p>
    </div>
  );
}
