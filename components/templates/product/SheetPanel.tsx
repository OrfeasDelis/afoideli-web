// The column beside the photographs: compact blocks in one fixed order, each only when the record has data for it. The
// facts, as a label-and-value list whose cells share hairlines, the features as short notes and a set's scope; the
// options, as the finishes' option groups and the sizes with their codes in a table that scrolls inside a labelled region
// with its first column pinned; then the one primary action and the save toggle.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryAction } from "@/components/ui/Button";
import { SaveToggle } from "@/components/ui/SaveButton";
import { headingUnit } from "@/components/ui/RangeExplorer/size-unit";
import { SetScope } from "@/components/ui/SetScope";
import type { EnquiryType, ProductView } from "@/lib/content";
import {
  bulletItems,
  codePattern,
  finishGroups,
  sampledFinishes,
  separateGroups,
  sheetFacts,
  sizeLegend,
  sizeRows,
  type CodePart,
  type PanelBlock,
  type SizeRow,
  type VersionTable,
} from "./model";
import { finishAxes } from "./finish-axes";
import { SheetAxes } from "./SheetAxes";
import { SheetOptions } from "./SheetOptions";

/** A code printed as a pattern, the parts left to be completed marked, and named for assistive technology. */
function CodeValue({ parts }: { readonly parts: readonly CodePart[] }): ReactElement {
  const t = useTranslations("site.product");
  return (
    <span className="fb-product-code-pattern">
      {parts.map((part, position) =>
        part.slot ? (
          <span key={`${position} ${part.text}`} className="fb-product-code-slot">
            {part.text}
            <span className="ad-sr">{` ${t("codeSlot")}`}</span>
          </span>
        ) : (
          part.text
        ),
      )}
    </span>
  );
}

/** A fact's value, or its printed bullets each on a line of its own, or a code's pattern with its parts marked. */
function FactValue({ label, value }: { readonly label: string; readonly value: string }): ReactElement {
  const pattern = codePattern(label, value);
  if (pattern !== null) return <CodeValue parts={pattern} />;
  const items = bulletItems(value);
  if (items === null) return <>{value}</>;
  return (
    <ul className="fb-product-bullets">
      {items.map((item, position) => (
        <li key={`${position} ${item}`}>{item}</li>
      ))}
    </ul>
  );
}

/**
 * A model's versions: one row per version, the measures the record prints for each as columns, in a table that scrolls
 * inside a labelled region with its first column pinned, as the sizes' table does.
 */
function VersionsTable({ table }: { readonly table: VersionTable }): ReactElement {
  const t = useTranslations("site.product");
  return (
    <div className="fb-product-versions">
      <h3 className="fb-product-versions__title">{t("versions")}</h3>
      <div className="ad-tablewrap" tabIndex={0} role="region" aria-label={t("versions")}>
        <table className="ad-table">
          <thead>
            <tr>
              <th scope="col">{t("version")}</th>
              {table.columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.version}>
                <th scope="row">{row.version}</th>
                {row.values.map((value, position) => (
                  <td key={`${position} ${value}`}>{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FactsBlock({ view }: { readonly view: ProductView }): ReactElement {
  const t = useTranslations("site.product");
  const { facts, notes, scope, versions } = sheetFacts(view, t);
  return (
    <section className="fb-product-block" data-block="facts" aria-labelledby="sheet-facts-title">
      <h2 id="sheet-facts-title" className="fb-product-subhead">
        {t("details")}
      </h2>
      {facts.length === 0 ? null : (
        <dl className="fb-product-facts">
          {facts.map((fact) => (
            <div key={fact.label} className={fact.wide ? "fb-product-facts__wide" : undefined}>
              <dt>{fact.label}</dt>
              <dd>
                <FactValue label={fact.label} value={fact.value} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {facts.some((fact) => codePattern(fact.label, fact.value) !== null) ? <p className="fb-product-code-note">{t("codePattern")}</p> : null}
      {versions === undefined ? null : <VersionsTable table={versions} />}
      {notes.length === 0 ? null : (
        <ul className="fb-product-notes">
          {notes.map((line, position) => (
            <li key={`${position} ${line}`}>{line}</li>
          ))}
        </ul>
      )}
      {scope === undefined ? null : <SetScope {...scope} />}
    </section>
  );
}

function SizesTable({ rows, legend }: { readonly rows: readonly SizeRow[]; readonly legend: string | undefined }): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("site.product");
  // «(cm)» only when no row prints its size in millimetres or metres, as the collection's matrix.
  const unit = headingUnit(rows.map((row) => row.size));
  return (
    <div className="fb-product-sizes">
      <div className="ad-tablewrap" tabIndex={0} role="region" aria-label={t("sizes")}>
        <table className="ad-table">
          <thead>
            <tr>
              <th scope="col">{unit === null ? ds("format") : `${ds("format")} (${unit})`}</th>
              <th scope="col">{t("thickness")}</th>
              <th scope="col">{t("codes")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, position) => (
              <tr key={`${position} ${row.size} ${row.variant}`}>
                <th scope="row">{row.size}</th>
                <td>{row.variant}</td>
                <td>
                  {row.codes.map((code, line) => (
                    <span key={`${line} ${code}`} className="fb-product-code">
                      {code}
                    </span>
                  ))}
                  {row.note === undefined ? null : <span className="fb-product-code">{row.note}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {legend === undefined ? null : <p className="fb-product-legend">{legend}</p>}
    </div>
  );
}

function OptionsBlock({ view }: { readonly view: ProductView }): ReactElement {
  const t = useTranslations("site.product");
  const rows = sizeRows(view);
  // Finishes the maker names as pairs are chosen one part at a time (finish-axes.ts); any others, as a list. A
  // furniture finish without a swatch shows its own sample in its chip (sampledFinishes). The articles sold separately
  // that the product takes follow the finishes, as lists of their own (SheetOptions).
  const finishes = sampledFinishes(view);
  const axes = finishAxes(finishes);
  const separate = separateGroups(view);
  return (
    <section className="fb-product-block" data-block="options" aria-labelledby="sheet-options-title">
      <h2 id="sheet-options-title" className="fb-product-subhead">
        {t("options")}
      </h2>
      {axes === null ? <SheetOptions groups={finishGroups(finishes, t)} separate={separate} /> : <SheetAxes model={axes} parts={view.finishParts} />}
      {axes === null ? null : <SheetOptions groups={[]} separate={separate} />}
      {rows.length === 0 ? null : <SizesTable rows={rows} legend={sizeLegend(view)} />}
    </section>
  );
}

/**
 * The one action's words for the request the sheet makes (the ds messages). The action stands beside the product's name
 * and photograph, so it does not repeat the name: by the content rules a button names the product only when it sits
 * away from it.
 */
function useActionLabel(request: EnquiryType): string {
  const ds = useTranslations("ds");
  if (request === "samples") return ds("requestSamples");
  if (request === "showroom") return ds("book");
  if (request === "project") return ds("discussProject");
  return ds("askAbout");
}

function ActionBlock({ view, request }: { readonly view: ProductView; readonly request: EnquiryType }): ReactElement {
  const label = useActionLabel(request);
  const image = view.media.card ?? view.gallery.find((picture) => picture !== null) ?? null;
  return (
    <div className="fb-actions fb-product-action" data-block="action">
      <EnquiryAction variant="primary" enquiryHref={view.enquiry.href}>
        {label}
      </EnquiryAction>
      <SaveToggle
        variant="secondary"
        item={{ id: view.id, kind: "model", name: view.name, brand: view.brand.name, href: view.href, ...(image === null ? {} : { image: image.src }) }}
      />
    </div>
  );
}

export interface SheetPanelProps {
  readonly view: ProductView;
  readonly blocks: readonly PanelBlock[];
  readonly request: EnquiryType;
}

export function SheetPanel({ view, blocks, request }: SheetPanelProps): ReactElement {
  return (
    <div className="fb-product-panel">
      {blocks.map((block) => {
        switch (block) {
          case "facts":
            return <FactsBlock key={block} view={view} />;
          case "options":
            return <OptionsBlock key={block} view={view} />;
          case "action":
            return <ActionBlock key={block} view={view} request={request} />;
        }
      })}
    </div>
  );
}
