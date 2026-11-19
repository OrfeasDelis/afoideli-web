// A section of the collection page, compact: its kicker and its heading on one hairline row at the card step, then the
// body, with the page's one rhythm (styles/floor-bath/collection.css). A section whose body brings its own heading (an
// editorial split) is named by a label instead. The h2's id names the section.
import type { ReactElement, ReactNode } from "react";

export interface CollectionSectionProps {
  readonly id: string;
  readonly kicker?: string;
  /** The h2; without one the section is named by `label`. */
  readonly title?: string;
  readonly label?: string;
  /** A line at the end of the head row: what the section leaves to another page. */
  readonly note?: string;
  /** The body draws its own columns to the window's edges (the compositions' sequence): only the head sits in the shell. */
  readonly bleed?: boolean;
  /** A class of the layout the section belongs to (round 15: the tile layout's bands), after the section's own. */
  readonly className?: string;
  readonly children: ReactNode;
}

export function CollectionSection({ id, kicker, title, label, note, bleed = false, className, children }: CollectionSectionProps): ReactElement {
  const head =
    title === undefined ? null : (
      <div className="fb-collection-section__head">
        {kicker === undefined ? null : <p className="kicker">{kicker}</p>}
        <h2 id={`${id}-title`}>{title}</h2>
        {note === undefined ? null : <p className="fb-collection-section__note">{note}</p>}
      </div>
    );
  return (
    <section
      className={className === undefined ? "fb-collection-section" : `fb-collection-section ${className}`}
      id={id}
      {...(title === undefined ? { "aria-label": label } : { "aria-labelledby": `${id}-title` })}
    >
      {bleed ? (
        <>
          <div className="shell">{head}</div>
          {children}
        </>
      ) : (
        <div className="shell">
          {head}
          {children}
        </div>
      )}
    </section>
  );
}
