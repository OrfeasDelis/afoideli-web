// The head of a detail page as the design's collection pages draw it (Collection SensiTerre, I Catini, Otis: .lab-hero,
// .lab-head in floor-bath.css): the breadcrumb, then the manufacturer block, the page's name as the one h1, and a deck, with
// the photograph and the fact rail after it as children. The h1 is the page's one h1. The kitchen page uses it; the
// collection and product pages have their own compact templates since round 14.
import Link from "next/link";
import type { ReactElement, ReactNode } from "react";
import { Breadcrumb } from "../Breadcrumb";
import type { Trail } from "../PageHero";

export interface LabHeadProps {
  readonly trail: Trail;
  /** The current page's name in the breadcrumb. */
  readonly current: string;
  /** The manufacturer as it writes its name, and where its page is when the site has one. */
  readonly brand: { readonly name: string; readonly href?: string };
  /** The line under the manufacturer: the sub-category or the kind of page. */
  readonly note?: string;
  readonly title: string;
  readonly deck?: string;
  /** The deck's column: links or buttons after it. */
  readonly actions?: ReactNode;
  /** The photograph and the fact rail. */
  readonly children?: ReactNode;
}

export function LabHead({ trail, current, brand, note, title, deck, actions, children }: LabHeadProps): ReactElement {
  return (
    <section className="lab-hero fb-lab-hero fb-detail-head">
      <div className="shell">
        <Breadcrumb items={trail} current={current} />
        <div className="lab-head">
          <div className="lab-brand">
            <p className="kicker">{brand.href === undefined ? brand.name : <Link href={brand.href}>{brand.name}</Link>}</p>
            {note === undefined ? null : <p>{note}</p>}
          </div>
          <div>
            <h1>{title}</h1>
          </div>
          {deck === undefined && actions === undefined ? null : (
            <div className="fb-lab-head__deck">
              {deck === undefined ? null : <p className="lab-deck">{deck}</p>}
              {actions}
            </div>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
