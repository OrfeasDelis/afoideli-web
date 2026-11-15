// The fact rail (FactRail in the system's catalogue bundle, .lab-facts): label over value, up to four across. It shows only
// what the record states; a rail with no fact draws nothing.
import type { ReactElement } from "react";

export interface Fact {
  readonly label: string;
  readonly value: string;
}

export function FactRail({ facts }: { readonly facts: readonly Fact[] }): ReactElement | null {
  if (facts.length === 0) return null;
  return (
    <dl className="lab-facts">
      {facts.map((fact, position) => (
        <div key={`${position} ${fact.label}`}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
