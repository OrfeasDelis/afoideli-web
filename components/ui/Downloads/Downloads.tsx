// Downloads: a typed list of documents, after the original template (tpl.downloads in
// design-system/vendor/components/bundle.js). Each row has its format tile, its title, a meta line
// «PDF · 9,4 MB · IT · EN · Kronos» and one action: «Λήψη», a secondary link that downloads a hosted file, or, for a
// document sent on request, «Αίτημα», a ghost enquiry action that leads to the page's enquiry form (EnquiryAction).
// Each action's hidden text completes its name with the document's, and a hosted file's with its format and size. The
// meta line leaves out a size or languages the source does not state («—»). The original ends a request row's meta
// line with «αποστέλλεται κατόπιν αιτήματος», a promise that the business sends the document; the content rules forbid
// promises the business has not confirmed, so it stays out (messages/register.json, template:downloads:sentOnRequest).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button, EnquiryAction } from "@/components/ui/Button";

/** The document formats the site lists: a closed list, as DOWNLOAD_TYPES in lib/content/constants.ts. */
export type DownloadType = "PDF" | "DWG" | "DXF" | "3DS" | "ZIP";

/**
 * A document as a view gives it, in the original package's shape (design-system/vendor/components/index.d.ts,
 * Download), in the page's language.
 */
export interface DownloadView {
  /** The supplier's document title. */
  readonly label: string;
  readonly type: DownloadType;
  /** The file's size formatted for the language ("9,4 MB"), or «—» when the source does not state it. */
  readonly size: string;
  /** The document's languages ("IT · EN"), or «—» when the source does not state them. */
  readonly lang: string;
  /** Who provides the document: the manufacturer, as it writes its name. */
  readonly source: string;
  /** available: a hosted file, downloaded from url; request: a document sent on request, with no file. */
  readonly status: "available" | "request";
  /** The hosted file's final address; "" for a document sent on request. */
  readonly url: string;
}

export interface DownloadsProps {
  readonly items: readonly DownloadView[];
  /**
   * Where «Αίτημα» leads: the enquiry form of the collection's or product's page, #enquiry. Without it the action is
   * a plain button, which does nothing until a behaviour wires it.
   */
  readonly enquiryHref?: string;
}

/** The value a view gives for a size or languages the source does not state. */
const NOT_STATED = "—";

/** «PDF · 9,4 MB · IT · EN · Kronos»: the stated parts, in that order. */
function metaLine({ type, size, lang, source }: DownloadView): string {
  return [type, size === NOT_STATED ? "" : size, lang === NOT_STATED ? "" : lang, source]
    .filter((part) => part !== "")
    .join(" · ");
}

interface ActionLabels {
  /** ds.download: «Λήψη». */
  readonly download: string;
  /** ds.request: «Αίτημα». */
  readonly request: string;
}

interface DownloadActionProps {
  readonly item: DownloadView;
  readonly labels: ActionLabels;
  readonly enquiryHref?: string;
}

function DownloadAction({ item, labels, enquiryHref }: DownloadActionProps): ReactElement {
  if (item.status === "available") {
    return (
      <Button
        variant="secondary"
        className="ad-download__action"
        href={item.url}
        download
        icon="download"
        srSuffix={`: ${item.label}, ${item.type} ${item.size}`}
      >
        {labels.download}
      </Button>
    );
  }
  return (
    <EnquiryAction variant="ghost" className="ad-download__action" srSuffix={`: ${item.label}`} enquiryHref={enquiryHref}>
      {labels.request}
    </EnquiryAction>
  );
}

export function Downloads({ items, enquiryHref }: DownloadsProps): ReactElement {
  const t = useTranslations("ds");
  const labels: ActionLabels = { download: t("download"), request: t("request") };
  return (
    <ul className="ad-downloads">
      {items.map((item, index) => (
        <li key={index} className="ad-download">
          <span className="ad-download__type" aria-hidden="true">
            {item.type}
          </span>
          <div>
            <p className="ad-download__name">{item.label}</p>
            <p className="ad-download__meta">{metaLine(item)}</p>
          </div>
          <DownloadAction item={item} labels={labels} enquiryHref={enquiryHref} />
        </li>
      ))}
    </ul>
  );
}
