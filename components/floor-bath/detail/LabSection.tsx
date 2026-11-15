// A section of a catalogue page as the design draws it: .lab-section (or .alt on the paler ground) with its .lab-section-head,
// a kicker, the h2 and a short note. Technical data stays on these light grounds, never the design's dark one (a standing
// client decision). The h2's id names the section.
import type { ReactElement, ReactNode } from "react";

export interface LabSectionProps {
  readonly id: string;
  readonly kicker?: string;
  /** The h2; a section with none (an editorial photograph) is named by `label` instead. */
  readonly title?: string;
  readonly label?: string;
  readonly note?: string;
  readonly alt?: boolean;
  readonly children: ReactNode;
}

export function LabSection({ id, kicker, title, label, note, alt = false, children }: LabSectionProps): ReactElement {
  return (
    <section
      className={`lab-section${alt ? " alt" : ""}`}
      id={id}
      {...(title === undefined ? { "aria-label": label } : { "aria-labelledby": `${id}-title` })}
    >
      <div className="shell">
        {title === undefined ? null : (
          <div className="lab-section-head">
            <p className="kicker">{kicker ?? ""}</p>
            <h2 id={`${id}-title`}>{title}</h2>
            {note === undefined ? null : <p>{note}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
