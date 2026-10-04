// The FormatMatrix preview (design-system/vendor/components/FormatMatrix/preview.html): Pierre Vive's sizes by surface,
// then the preview's own table of decors and trims (its markup on the system's table classes; no component draws it)
// beside the matrix again in a 358px page, where it scrolls inside its frame with the size column pinned. Thicknesses
// take a non-breaking space before mm (CLAUDE.md), where the preview's table writes a plain one; a decor the demo flags
// for checking keeps the preview's «έλεγχος» badge.
import type { ReactElement } from "react";
import { FormatMatrix } from "@/components/ds/FormatMatrix";
import { required, type Lang } from "../demo/data";
import { formatMatrixProps, millimetres } from "../demo/props/format-matrix";
import { pierreVive } from "../demo/records";
import { Column, DemoTitle, gap, NarrowPage, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

interface PieceRow {
  readonly name: string;
  readonly flagged: boolean;
  readonly format: string;
  readonly thickness: number;
  readonly codes: string;
}

/** Pierre Vive's trims, named in the page's language, then its decors, as the preview's table lists them. */
function pieces(lang: Lang): readonly PieceRow[] {
  const trims = required(pierreVive.trims, "pierre-vive trims").map((trim) => ({ ...trim, name: trim[lang] || trim.el, flagged: false }));
  const decors = required(pierreVive.decors, "pierre-vive decors").map((decor) => ({ ...decor, flagged: "flag" in decor && decor.flag === true }));
  return [...trims, ...decors];
}

/** The preview's table of decors and trims: a compact list, codes as a range. */
function PiecesTable({ lang }: { readonly lang: Lang }): ReactElement {
  return (
    <div className="ad-tablewrap" tabIndex={0} role="region" aria-label="Τεμάχια και διακοσμητικά">
      <table className="ad-table">
        <thead>
          <tr>
            <th scope="col">Τεμάχιο</th>
            <th scope="col">Μέγεθος (cm)</th>
            <th scope="col">Πάχος</th>
            <th scope="col">Κωδικοί (Loire → Brionne)</th>
          </tr>
        </thead>
        <tbody>
          {pieces(lang).map((piece) => (
            <tr key={piece.codes}>
              <th scope="row">
                {piece.name}
                {piece.flagged && (
                  <>
                    {" "}
                    <span className="ad-badge" title="Βλ. μητρώο περιεχομένου">
                      έλεγχος
                    </span>
                  </>
                )}
              </th>
              <td>{piece.format}</td>
              <td>{millimetres(piece.thickness, lang)}</td>
              <td className="ad-tech">{piece.codes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FormatMatrixPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const matrix = formatMatrixProps([pierreVive, { lang }]);
  return (
    <PreviewMain name="format-matrix" locale={lang}>
      <DemoTitle>Pierre Vive: sizes × surfaces (thickness and Grip as badges)</DemoTitle>
      <FormatMatrix {...matrix} />
      <div className="ad-cols" style={{ marginTop: gap(48) }}>
        <Column span={7}>
          <DemoTitle>Decors and trims: a compact list, codes as a range</DemoTitle>
          <PiecesTable lang={lang} />
        </Column>
        <Column span={5}>
          <DemoTitle>390px: the table scrolls inside its frame; the size column stays pinned</DemoTitle>
          <NarrowPage width={358} bordered padding="var(--space-3)">
            <FormatMatrix {...matrix} />
          </NarrowPage>
        </Column>
      </div>
    </PreviewMain>
  );
}
