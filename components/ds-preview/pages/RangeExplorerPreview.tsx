// The RangeExplorer preview (design-system/vendor/components/RangeExplorer/preview.html): Pierre Vive's range live,
// Loire on Noble chosen first; the colour and the surface follow the supplier's tables, and the exact selection is
// saved through the page's saved list, which raises the layout's toast. «Ζητήστε δείγματα» is the enquiry button
// (EnquiryAction), which the package's preview answers with its demo toast; the page has no enquiry form, so here it
// does nothing, and the caption under the explorer says so, naming it as the explorer labels it.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { RangeExplorer } from "@/components/ui/RangeExplorer";
import { explorerProps } from "../demo/props/range-explorer";
import { pierreVive } from "../demo/records";
import { DemoTitle, gap, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

export function RangeExplorerPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  return (
    <PreviewMain name="range-explorer" locale={lang}>
      <DemoTitle>
        Live with Pierre Vive data: pick a colour (arrow keys work), then a surface; sizes and codes follow the supplier tables
      </DemoTitle>
      <RangeExplorer {...explorerProps([pierreVive, { lang, colour: "loire", surface: "noble" }])} />
      <p className="ad-caption" style={{ marginTop: gap(16) }}>
        «{ds("requestSamples")}» is the system&apos;s enquiry button: this page has no enquiry form, so here it does nothing.
      </p>
    </PreviewMain>
  );
}
