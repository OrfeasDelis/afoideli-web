// The system's FormatMatrix, tpl.formatMatrix in bundle.js (README; bundle.css .ad-table--matrix, .ad-legend): which
// sizes exist in which surface and thickness, as one table instead of a card per format. The rows are the sizes, in
// the order the surfaces first list them; the columns are the surfaces; a cell holds the badges of that size in that
// surface, or «—» with «δεν διατίθεται» for assistive technology. The table keeps its structure on narrow screens: it
// scrolls inside a focusable, labelled region whose size column bundle.css pins. The legend under it explains the
// badges in the record's own words (formatLegend, DECISIONS.md 1.6), then the dash, then the record's notes, which is
// the order of the system's literal legend. Sizes, thicknesses and labels arrive as the supplier prints them, the
// thickness formatted for the language by the view. Round 17, wave 5: the legend names the dash only when a cell is one,
// and is not drawn when it has nothing to say; the size column's heading names centimetres only when no row prints its
// size in millimetres or metres (headingUnit); a thickness the supplier prints as text stands as printed, not as a badge.
import { useTranslations } from "next-intl";
import { Fragment, type ReactElement } from "react";
import { headingUnit } from "@/components/ui/RangeExplorer/size-unit";

/** A column of the matrix: one of the collection's surfaces. */
export interface FormatMatrixSurface {
  readonly id: string;
  /** The surface's name as the manufacturer writes it. */
  readonly name: string;
}

/** One documented size row of a surface, as a view gives it: printed values, formatted for the page's language. */
export interface FormatMatrixRow {
  /** The size exactly as the supplier prints it, in centimetres ("120×280"). */
  readonly format: string;
  /** The thickness with its unit, formatted for the language ("9 mm", "8,5 mm"). */
  readonly thickness: string;
  /** The record's name for the row's anti-slip version ("Grip"); absent on a plain row. */
  readonly grip?: string;
  /** The supplier's label for the row ("2.0"), shown in brackets after the thickness. */
  readonly label?: string;
}

/** An item of the record's formatLegend: a badge and what it means, or a note on the whole table. */
export interface FormatLegendItem {
  /** The badge as the matrix shows it ("9 mm", "Grip"); without one, the item is a note and follows the badges. */
  readonly badge?: string;
  /** What the badge means, or the note, in the page's language. */
  readonly meaning: string;
}

export interface FormatMatrixProps {
  /** The columns, in the record's order. */
  readonly surfaces: readonly FormatMatrixSurface[];
  /** Each surface's rows by its id, as Collection.formats; a surface with no entry offers no size. */
  readonly formats: Readonly<Record<string, readonly FormatMatrixRow[] | undefined>>;
  /** The record's formatLegend, in its order. */
  readonly legend: readonly FormatLegendItem[];
}

/** A row's badge as the template writes it: "9 mm", "9 mm Grip", "20 mm (2.0)". */
function badgeOf({ thickness, grip, label }: FormatMatrixRow): string {
  return `${thickness}${grip ? ` ${grip}` : ""}${label ? ` (${label})` : ""}`;
}

/** A thickness as the view formats a number: «9 mm», «8,5 mm», «10 cm». */
const MEASURE = /^\d+(?:[.,]\d+)?\s?(?:mm|cm)(?:\s|\(|$)/u;

/**
 * Round 17, wave 5: whether a cell's badge holds a thickness the supplier prints as text («mm. 15 (nobile 4 mm.)*»,
 * Impregnati), which is shown as printed, not as a badge, whose capitals would change it.
 */
const printedText = (badge: string): boolean => !MEASURE.test(badge);

/** The sizes of all surfaces, each once, in the order the surfaces first list them. */
function sizesOf(surfaces: readonly FormatMatrixSurface[], formats: FormatMatrixProps["formats"]): readonly string[] {
  return [...new Set(surfaces.flatMap((surface) => (formats[surface.id] ?? []).map((row) => row.format)))];
}

/** The badges of one size in one surface, each once, in the rows' order. */
function badgesOf(rows: readonly FormatMatrixRow[], size: string): readonly string[] {
  return [...new Set(rows.filter((row) => row.format === size).map(badgeOf))];
}

interface CellProps {
  readonly badges: readonly string[];
  /** «δεν διατίθεται», for assistive technology, when the surface has no row of this size. */
  readonly notOffered: string;
}

function MatrixCell({ badges, notOffered }: CellProps): ReactElement {
  if (badges.length === 0) {
    return (
      <td className="is-none">
        <span aria-hidden="true">—</span>
        <span className="ad-sr">{notOffered}</span>
      </td>
    );
  }
  return (
    <td>
      {badges.map((badge, index) => (
        <Fragment key={badge}>
          {index > 0 && " "}
          {printedText(badge) ? badge : <span className="ad-badge">{badge}</span>}
        </Fragment>
      ))}
    </td>
  );
}

/** Whether a surface leaves a size out, so that a cell of the table is «—». */
function hasGap(surfaces: readonly FormatMatrixSurface[], formats: FormatMatrixProps["formats"], sizes: readonly string[]): boolean {
  return sizes.some((size) => surfaces.some((surface) => badgesOf(formats[surface.id] ?? [], size).length === 0));
}

interface LegendProps {
  readonly items: readonly FormatLegendItem[];
  /** «δεν διατίθεται», when a cell of the table is «—»; undefined when none is, so the legend does not name the dash. */
  readonly notOffered?: string;
}

function Legend({ items, notOffered }: LegendProps): ReactElement | null {
  const badges = items.filter((item) => item.badge);
  const notes = items.filter((item) => !item.badge);
  if (badges.length === 0 && notes.length === 0 && notOffered === undefined) return null;
  return (
    <p className="ad-legend">
      {badges.map((item, index) => (
        <span key={`badge-${index}`}>
          <span className="ad-badge">{item.badge}</span>
          {` ${item.meaning}`}
        </span>
      ))}
      {notOffered === undefined ? null : <span>{`— ${notOffered}`}</span>}
      {notes.map((item, index) => (
        <span key={`note-${index}`}>{item.meaning}</span>
      ))}
    </p>
  );
}

export function FormatMatrix({ surfaces, formats, legend }: FormatMatrixProps): ReactElement {
  const t = useTranslations("tpl.formatMatrix");
  const ds = useTranslations("ds");
  const notOffered = t("notOffered");
  const sizes = sizesOf(surfaces, formats);
  const unit = headingUnit(sizes);
  return (
    <>
      <div className="ad-tablewrap" tabIndex={0} role="region" aria-label={t("regionLabel")}>
        <table className="ad-table ad-table--matrix">
          <caption className="ad-sr">{t("caption")}</caption>
          <thead>
            <tr>
              <th scope="col">{unit === null ? ds("format") : `${ds("format")} (${unit})`}</th>
              {surfaces.map((surface) => (
                <th key={surface.id} scope="col">
                  {surface.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sizes.map((size) => (
              <tr key={size}>
                <th scope="row">{size}</th>
                {surfaces.map((surface) => (
                  <MatrixCell key={surface.id} badges={badgesOf(formats[surface.id] ?? [], size)} notOffered={notOffered} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Legend items={legend} {...(hasGap(surfaces, formats, sizes) ? { notOffered } : {})} />
    </>
  );
}
