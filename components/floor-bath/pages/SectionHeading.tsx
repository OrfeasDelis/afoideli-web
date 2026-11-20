// A section's heading as the design's pages draw it (.compact-heading in floor-bath.css): a kicker over the h2 on the left, a
// short line or a link on the right. The h2 carries the id the section is named by.
import Link from "next/link";
import type { ReactElement } from "react";
import { Go } from "@/components/floor-bath/Mark";

export interface SectionHeadingProps {
  readonly id: string;
  readonly title: string;
  readonly kicker?: string;
  readonly note?: string;
  readonly link?: { readonly href: string; readonly label: string };
}

export function SectionHeading({ id, title, kicker, note, link }: SectionHeadingProps): ReactElement {
  return (
    <div className="compact-heading fb-section-heading">
      <div>
        {kicker === undefined ? null : <p className="kicker">{kicker}</p>}
        <h2 id={id}>{title}</h2>
      </div>
      {note === undefined ? null : <p>{note}</p>}
      {link === undefined ? null : (
        <Link className="editorial-link fb-section-heading__link" href={link.href}>
          {link.label} <Go />
        </Link>
      )}
    </div>
  );
}
