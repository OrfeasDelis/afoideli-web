// The size list's rows, tpl.formatRows in bundle.js (RangeExplorer README; bundle.css .ad-formatlist): for the chosen
// surface, one row per size the supplier's code tables list: «120×280 cm · 6 mm», its badges (the anti-slip version as
// the record names it, the supplier's label such as «2.0»), then the chosen colour's code, which bundle.css sets in
// color-text-secondary with tabular figures, or nothing where the tables give none. Sizes and thicknesses arrive as the
// supplier prints them, the thickness formatted for the language by the view; «cm» is added only to a size that names no
// unit of its own (sizeWithUnit). The caller writes the .ad-formatlist
// around them: the range explorer, the range selector (M-6) and the product's formats list (M-12).
import type { ReactElement } from "react";
import type { FormatMatrixRow } from "@/components/ui/FormatMatrix";
import { sizeWithUnit } from "./size-unit";

/** One row of the list: a documented size row, with the chosen colour's code. */
export interface FormatRowView extends FormatMatrixRow {
  /** The chosen colour's code as the supplier prints it; left out where the tables give none. */
  readonly code?: string;
}

export interface FormatRowsProps {
  readonly rows: readonly FormatRowView[];
}

export function FormatRows({ rows }: FormatRowsProps): ReactElement {
  return (
    <>
      {rows.map((row, index) => (
        // Rows may repeat a size and a thickness (a plain and a Grip row), so their place is their key.
        <div key={index} className="ad-formatlist__row">
          <span>
            {`${sizeWithUnit(row.format)} · ${row.thickness} `}
            {row.grip ? <span className="ad-badge">{row.grip}</span> : null}
            {row.grip ? " " : null}
            {row.label ? <span className="ad-badge">{row.label}</span> : null}
          </span>
          <span className="ad-formatlist__code">{row.code ?? ""}</span>
          <span />
        </div>
      ))}
    </>
  );
}
