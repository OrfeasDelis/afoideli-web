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

/**
 * The record's fact lines as rail entries: «4 χρώματα» is the value 4 under «Χρώματα», «6 / 9 / 20 mm» the value under
 * «Πάχος». A line that matches neither is kept whole under «Συλλογή», never reworded.
 */
export function factsFromLines(lines: readonly string[]): readonly Fact[] {
  return lines.map((line) => {
    const counted = /^(\d+)\s+(\p{L}+)$/u.exec(line);
    if (counted?.[1] !== undefined && counted[2] !== undefined) {
      return { label: counted[2].charAt(0).toLocaleUpperCase("el") + counted[2].slice(1), value: counted[1] };
    }
    if (/\bmm$/.test(line)) return { label: "Πάχος", value: line };
    return { label: "Συλλογή", value: line };
  });
}
