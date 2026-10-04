// M-3, the section header with a link or a count (SITE_PLAN.md 3.5), on Home and Brand: the section's h2 on the left,
// which names the section (aria-labelledby on the section, by the id given here), and on the right either the system's
// result count, «5 συλλογές», or an arrow link; flex, wrapping, space-between, bottom-aligned, over a hairline. It is
// used only where a link or a count sits on the right; the wide feature (M-9) heads itself with the row and its title
// alone. Everywhere else the system's own section head applies: the eyebrow with its lead rule, then the h2.
import type { ReactElement } from "react";
import { ArrowLink } from "@/components/ds/Button";
import type { CountUnit } from "@/components/ds/FilterBar";
import type { LinkView } from "@/components/ds/types";

/** A count on the right: the number, and its unit in the page's language, «συλλογή» for one, «συλλογές» for others. */
export interface HeadRowCount {
  readonly value: number;
  readonly unit: CountUnit;
}

interface HeadRowBase {
  /** The h2's id, by which the section the row heads is named. */
  readonly id: string;
  readonly title: string;
}

/** What sits on the right: a count, an arrow link, or, for the wide feature, nothing. */
type HeadRowEnd =
  | { readonly count: HeadRowCount; readonly link?: undefined }
  | { readonly link: LinkView; readonly count?: undefined }
  | { readonly count?: undefined; readonly link?: undefined };

export type HeadRowProps = HeadRowBase & HeadRowEnd;

export function HeadRow({ id, title, count, link }: HeadRowProps): ReactElement {
  return (
    <div className="site-headrow">
      <h2 className="ad-h2" id={id}>
        {title}
      </h2>
      {count ? (
        <p className="ad-resultcount">
          <strong>{count.value}</strong>
          {` ${count.value === 1 ? count.unit.one : count.unit.other}`}
        </p>
      ) : null}
      {link ? <ArrowLink href={link.href}>{link.label}</ArrowLink> : null}
    </div>
  );
}
