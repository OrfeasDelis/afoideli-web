// The configuration readout (.config-readout): the current choice, label over value, two across. An empty value reads «—».
import type { ReactElement } from "react";

export interface ReadoutEntry {
  readonly label: string;
  readonly value: string | null;
}

export function ConfigReadout({ entries }: { readonly entries: readonly ReadoutEntry[] }): ReactElement {
  return (
    <div className="config-readout">
      {entries.map((entry) => (
        <div key={entry.label}>
          <small>{entry.label}</small>
          <b>{entry.value !== null && entry.value !== "" ? entry.value : "—"}</b>
        </div>
      ))}
    </div>
  );
}
