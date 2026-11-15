// The head of a collection page as the design's collection pages draw it (Collection SensiTerre, I Catini, Otis: .lab-hero,
// .lab-head in floor-bath.css): the breadcrumb, then the manufacturer block, the page's name as the one h1, and a deck, with
// the photograph and the fact rail after it as children. The h1 is the page's one h1.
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

export interface ProductHeadProps {
  readonly trail: Trail;
  /** The current page's name in the breadcrumb. */
  readonly current: string;
  /** The kicker line: the manufacturer, the collection and the type, with links where the site has a page. */
  readonly kicker: ReactNode;
  readonly title: string;
  readonly lead?: string;
  /** The fact rail. */
  readonly facts?: ReactNode;
  /** The actions after the facts. */
  readonly actions?: ReactNode;
  /** A line under the actions: what the source does not give. */
  readonly note?: string;
  /** The gallery or the photograph beside the text. */
  readonly media: ReactNode;
}

/**
 * The head of a product page as the design's Product and Otis Product pages draw it (.product-hero): the breadcrumb, then
 * two columns, the text (kicker line, the name as the one h1, a lead, the fact rail, the actions) beside the media.
 */
export function ProductHead({ trail, current, kicker, title, lead, facts, actions, note, media }: ProductHeadProps): ReactElement {
  return (
    <section className="product-hero fb-product-head fb-detail-head">
      <div className="shell">
        <Breadcrumb items={trail} current={current} />
        <div className="fb-product-head__grid">
          <div className="fb-product-head__text">
            <p className="kicker">{kicker}</p>
            <h1>{title}</h1>
            {lead === undefined ? null : <p className="fb-product-head__lead">{lead}</p>}
            {facts}
            {actions === undefined ? null : <div className="fb-actions">{actions}</div>}
            {note === undefined ? null : <p className="fb-product-head__note">{note}</p>}
          </div>
          <div className="fb-product-head__media">{media}</div>
        </div>
      </div>
    </section>
  );
}
