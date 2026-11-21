// A sheet's configurations (round 17, wave 5; ConfigurationTableView, Antonio Lupi Street), for a collection the maker prints
// without products: the rows, each cell as printed, in the system's technical table (bundle.css .ad-tablewrap, .ad-table):
// a table at every width, scrolling inside a labelled region that takes focus, its first column the rows' headers, pinned
// by the system's stylesheet; it never becomes cards. A cell the sheet does not print is empty, not a dash. While the
// table is not complete, the system's neutral notice says so, in the view's words or the site's. The request names the
// collection (the page's enquiry band): a row is not yet an item of the enquiry, which needs the server to read it back
// from the record (the Enquiries track; report, wave 5). Round 17, wave 5 (a draft awaiting the owner): a column that
// tells no configuration apart, every row printing it alike or all rows but one, is said once above the table, the one
// row that prints otherwise named (configuration-layout.ts); every other column stands in the table as printed.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryAction } from "@/components/ds/Button";
import { Notice } from "@/components/ds/Feedback";
import { countLabel } from "@/components/prototype/count-label";
import { unitOf } from "@/components/site/i18n";
import type { CollectionView, ConfigurationTableView } from "@/lib/content";
import { CollectionSection } from "./CollectionSection";
import { configurationLayout, type SharedColumn } from "./configuration-layout";
import { RecordSource } from "./shared/RecordSource";

/** The columns said once: each its label and the value its rows print, and the one row that prints another, by its header. */
function SharedColumns({ shared }: { readonly shared: readonly SharedColumn[] }): ReactElement {
  const t = useTranslations("site.collection");
  return (
    <dl className="fb-collection-facts fb-config-shared">
      {shared.map((column) => (
        <div key={column.label}>
          <dt>{column.label}</dt>
          <dd>
            {column.value}
            {column.except === undefined ? null : <span className="fb-config-shared__except">{t("configurationExcept", { row: column.except.row, value: column.except.value })}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ConfigurationsSection({ view, table }: { readonly view: CollectionView; readonly table: ConfigurationTableView }): ReactElement {
  const t = useTranslations("site.collection");
  const units = useTranslations("site.units");
  const common = useTranslations("site.common");
  const layout = configurationLayout(table);
  const [first, ...rest] = layout.columns;
  const note = table.note ?? (table.complete ? null : t("configurationsIncomplete"));
  return (
    <CollectionSection id="configurations" kicker={countLabel(table.rows.length, unitOf(units, "configurations"))} title={t("configurations")} className="fb-record-configurations">
      {note === null ? null : <Notice>{note}</Notice>}
      {layout.shared.length === 0 ? null : <SharedColumns shared={layout.shared} />}
      <div className="ad-tablewrap fb-config-table" tabIndex={0} role="region" aria-label={t("configurations")}>
        <table className="ad-table">
          <thead>
            <tr>
              {layout.columns.map((column) => (
                <th key={column.key} scope="col">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index}>
                <th scope="row">{first === undefined ? null : (row.cells[first.key] ?? "")}</th>
                {rest.map((column) => (
                  <td key={column.key}>{row.cells[column.key] ?? ""}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <RecordSource source={table.source} />
      <div className="fb-actions">
        <EnquiryAction variant="secondary" enquiryHref={view.enquiry.href}>
          {common("askAbout", { name: view.name })}
        </EnquiryAction>
      </div>
    </CollectionSection>
  );
}
