// The centred section head (round 12, Home after the reference): the section's h2 in the middle, and under it whatever
// belongs to the head, such as the count line. The h2's id names the section (aria-labelledby on the section). HeadRow,
// the h2 on the left over a hairline, stays for the other pages.
import type { ReactElement, ReactNode } from "react";

export interface CentreHeadProps {
  /** The h2's id, by which the section the head names is labelled. */
  readonly id: string;
  readonly title: string;
  /** What sits under the title: the count line. */
  readonly children?: ReactNode;
}

export function CentreHead({ id, title, children }: CentreHeadProps): ReactElement {
  return (
    <div className="site-centrehead">
      <h2 className="ad-h2" id={id}>
        {title}
      </h2>
      {children}
    </div>
  );
}
