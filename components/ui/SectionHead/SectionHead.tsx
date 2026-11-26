// Section head, as the original page recipes write it (sectionHead() in design-system/vendor/components/bundle.js, and
// their enquiry bands): a stack holding the eyebrow, which the stylesheet draws after the lead rule, then the section's
// h2.ad-h2, titled by its content, then what the section adds under its heading, such as one .ad-body sentence. The
// lead rule appears once per section and never alone. The original proof pages space the stack with an inline style;
// the site carries that spacing on the class the page passes (SECTION_HEAD_CLASS in components/site/Rhythm/classes.ts),
// so the stack writes none of its own.
import type { ReactElement, ReactNode } from "react";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { cx } from "@/components/ui/html";

export interface SectionHeadProps {
  /** The section's tag, after the lead rule, in the page's language. */
  readonly eyebrow: string;
  /** The section's heading, in the page's language. */
  readonly title: string;
  /** The heading's id, for a section that names itself by it (aria-labelledby). */
  readonly titleId?: string;
  /** What follows the heading inside the head, such as one .ad-body.ad-muted.ad-measure sentence. */
  readonly children?: ReactNode;
  /** The page's class for the stack: SECTION_HEAD_CLASS (components/site/Rhythm/classes.ts), which spaces it. */
  readonly className?: string;
}

export function SectionHead({ eyebrow, title, titleId, children, className }: SectionHeadProps): ReactElement {
  return (
    <div className={cx("ad-stack", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="ad-h2" id={titleId}>{title}</h2>
      {children}
    </div>
  );
}
