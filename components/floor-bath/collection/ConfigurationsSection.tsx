// A sheet's configurations (round 17, wave 5; ConfigurationTableView, Antonio Lupi Street), for a collection the maker prints
// without products: the rows, each cell as printed, in the system's technical table (bundle.css .ad-tablewrap, .ad-table):
// a table at every width, scrolling inside a labelled region that takes focus, its first column the rows' headers, pinned
// by the system's stylesheet; it never becomes cards. A cell the sheet does not print is empty, not a dash. While the
// table is not complete, the system's neutral notice says so, in the view's words or the site's. The request names the
// collection (the page's enquiry band): a row is not yet an item of the enquiry, which needs the server to read it back
// from the record (the Enquiries track; report, wave 5).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryAction } from "@/components/ds/Button";
import { Notice } from "@/components/ds/Feedback";
import { countLabel } from "@/components/prototype/count-label";
import { unitOf } from "@/components/site/i18n";
import type { CollectionView, ConfigurationTableView } from "@/lib/content";
import { CollectionSection } from "./CollectionSection";
import { RecordSource } from "./shared/RecordSource";

export function ConfigurationsSection({ view, table }: { readonly view: CollectionView; readonly table: ConfigurationTableView }): ReactElement {
  const t = useTranslations("site.collection");
  const units = useTranslations("site.units");
  const common = useTranslations("site.common");
  const [first, ...rest] = table.columns;
  const note = table.note ?? (table.complete ? null : t("configurationsIncomplete"));
  return (
    <CollectionSection id="configurations" kicker={countLabel(table.rows.length, unitOf(units, "configurations"))} title={t("configurations")} className="fb-record-configurations">
      {note === null ? null : <Notice>{note}</Notice>}
      <div className="ad-tablewrap fb-config-table" tabIndex={0} role="region" aria-label={t("configurations")}>
        <table className="ad-table">
          <thead>
            <tr>
              {table.columns.map((column) => (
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
