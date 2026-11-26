// Eyebrow (the original template's tpl.eyebrow): the section tag after the lead rule, which the stylesheet draws
// before it (.ad-eyebrow::before). One per section and never alone: the section's h2 follows it.
import type { ReactElement } from "react";

export interface EyebrowProps {
  /** The tag, in the page's language. */
  readonly children: string;
}

export function Eyebrow({ children }: EyebrowProps): ReactElement {
  return <p className="ad-eyebrow">{children}</p>;
}
