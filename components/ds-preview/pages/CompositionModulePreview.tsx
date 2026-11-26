// The CompositionModule preview (design-system/vendor/components/CompositionModule/preview.html): the demo's kitchen
// programme, Kover Kitchen Outdoor, in the page's width. Neither of its actions works here, where the package's preview
// answers «Συζητήστε το έργο σας» with its demo toast and saves the programme: the first is the enquiry button
// (EnquiryAction) and the page has no enquiry form; the second is a static button, not wired to the saved list, since
// no page of the site renders the module. The caption under the module says so, naming both as the module labels them.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { CompositionModule } from "@/components/ui/CompositionModule";
import { compositionProps } from "../demo/props/composition";
import { kitchen } from "../demo/records";
import { gap, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

export function CompositionModulePreview({ locale }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  return (
    <PreviewMain name="composition-module" locale={locale} flush>
      <div className="ad-wrap" style={{ paddingBlock: `${gap(32)} ${gap(64)}` }}>
        <CompositionModule {...compositionProps([kitchen, { lang: locale }])} />
        <p className="ad-caption" style={{ marginTop: gap(16) }}>
          «{ds("discussProject")}» is the system&apos;s enquiry button: this page has no enquiry form, so here it does nothing.
          «{ds("save")}» is not wired to the saved list while kitchen pages are deferred, so here it does nothing.
        </p>
      </div>
    </PreviewMain>
  );
}
