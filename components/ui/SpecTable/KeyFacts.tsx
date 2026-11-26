// SpecTable's key facts, tpl.specs in bundle.js (SpecTable README, "Key facts"; bundle.css .ad-specs): a definition list
// of labels and values, the values in tabular figures, two columns from 600px and stacked below; the compact variant
// sits in side panels. Values arrive exactly as the supplier prints them, never rounded or converted. A fact that no
// source gives is not a row: it stays in the record's unknown list.
import type { ReactElement } from "react";
import { cx } from "@/components/ui/html";

/** One key fact: its label in the page's language, and its value as printed, units after a non-breaking space. */
export interface KeyFact {
  readonly label: string;
  readonly value: string;
}

export interface KeyFactsProps {
  readonly rows: readonly KeyFact[];
  /** The narrower variant for side panels and compositions. */
  readonly compact?: boolean;
}

export function KeyFacts({ rows, compact = false }: KeyFactsProps): ReactElement {
  return (
    <dl className={cx("ad-specs", compact && "ad-specs--compact")}>
      {rows.map((row, index) => (
        <div key={index} className="ad-specs__row">
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
