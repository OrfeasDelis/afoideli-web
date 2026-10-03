// SpecTable's technical table, tpl.techTable in bundle.js (SpecTable README, "Technical table"; bundle.css section 14):
// performance data with its norms, one column per product variant. It scrolls inside a labelled region that takes
// focus, with its first column pinned by bundle.css, and keeps its structure on narrow screens: it never becomes cards.
// A row whose values are equal in every column is one merged cell. The source line follows the table; the site
// requires it (SITE_PLAN.md 2.7, item 9).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";

export interface TechTableRow {
  /** The property, in the page's language. */
  readonly label: string;
  /** The norm the value is measured by, as printed (ISO 10545-3). */
  readonly norm: string;
  /** One value per column, exactly as the supplier prints it. */
  readonly values: readonly string[];
  /** The values are equal in every column: one cell spans them all and shows the first. */
  readonly span?: boolean;
}

export interface TechTableProps {
  /** One heading per product variant (6 mm, 9 mm Grip), as printed. */
  readonly columns: readonly string[];
  readonly rows: readonly TechTableRow[];
  /** The document the values come from (Κατάλογος Pierre Vive, σ.134–135), in the page's language. */
  readonly source: string;
}

/** The inline style the template gives the source line. */
const SOURCE_LINE_STYLE = { marginTop: "8px" } as const;

function cells(row: TechTableRow, columns: number): ReactElement | ReactElement[] {
  if (row.span) return <td colSpan={columns}>{row.values[0]}</td>;
  return row.values.map((value, index) => <td key={index}>{value}</td>);
}

export function TechTable({ columns, rows, source }: TechTableProps): ReactElement {
  const t = useTranslations("tpl.techTable");
  return (
    <>
      <div className="ad-tablewrap" tabIndex={0} role="region" aria-label={t("regionLabel")}>
        <table className="ad-table ad-table--tech">
          <thead>
            <tr>
              <th scope="col">{t("property")}</th>
              {columns.map((column, index) => (
                <th key={index} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                <th scope="row">
                  {row.label}
                  <span className="ad-table__norm">{row.norm}</span>
                </th>
                {cells(row, columns.length)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ad-caption" style={SOURCE_LINE_STYLE}>
        {t("source", { source })}
      </p>
    </>
  );
}
