// The facts line (.ad-facts), as the original tpl.collectionCard and tpl.modelCard write it: two or three counts and
// ranges from the source, «4 χρώματα · 3 επιφάνειες · 6 / 9 / 20 mm», in tabular figures. The stylesheet draws the
// middle dot between them. A card writes the line under its name; a title row may write it too.
import type { ReactElement } from "react";

export interface FactsProps {
  /** The facts as the source states them, in the page's language; none renders nothing. */
  readonly facts: readonly string[];
}

export function Facts({ facts }: FactsProps): ReactElement | null {
  if (facts.length === 0) return null;
  return (
    <ul className="ad-facts">
      {facts.map((fact, index) => (
        <li key={index}>{fact}</li>
      ))}
    </ul>
  );
}
