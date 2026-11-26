// The Downloads preview (design-system/vendor/components/Downloads/preview.html): Pierre Vive's list (one hosted file,
// two on request) beside Highline's. The hosted file, the Kore & More journal, links to the vendored PDF where a static
// import serves it (demoFile), so «Λήψη» downloads it. «Αίτημα» is the system's enquiry button (EnquiryAction): with no
// form on the page it does nothing, so the caption says that instead of the preview's promise of a prefilled enquiry.
// The caption names both buttons as the lists label them, in the page's language.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Downloads } from "@/components/ui/Downloads";
import { demoFile } from "../demo/assets";
import { required } from "../demo/data";
import { downloadsProps } from "../demo/props/downloads";
import { highline, pierreVive } from "../demo/records";
import { Column, DemoTitle, gap, languageName, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

export function DownloadsPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  const collection = required(pierreVive.downloads, "pierre-vive downloads");
  const model = required(highline.downloads, "highline downloads");
  return (
    <PreviewMain name="downloads" locale={lang}>
      <div className="ad-cols">
        <Column span={7}>
          <DemoTitle>Collection · Pierre Vive (one hosted file, two on request)</DemoTitle>
          <Downloads {...downloadsProps([collection, { lang }], demoFile)} />
        </Column>
        <Column span={5}>
          <DemoTitle>Model · {languageName(lang)}</DemoTitle>
          <Downloads {...downloadsProps([model, { lang }], demoFile)} />
        </Column>
      </div>
      <p className="ad-caption" style={{ marginTop: gap(16) }}>
        «{ds("download")}» downloads the real Kore &amp; More PDF stored with this system. «{ds("request")}» is the system&apos;s
        enquiry button: this page has no enquiry form, so here it does nothing.
      </p>
    </PreviewMain>
  );
}
