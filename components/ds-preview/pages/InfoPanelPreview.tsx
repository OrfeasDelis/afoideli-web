// The InfoPanel preview (design-system/vendor/components/InfoPanel/preview.html): Dave Cabinet Highline's panel as on
// the model page, then again in the second half of the twelve columns, both in the page's language (the preview's
// second panel is its English one). The primary action is the enquiry button and the visit link leads to "#", since the
// page has no enquiry form: where the package's preview answers both with its demo toast, they do nothing here, so a
// caption under each panel says so, naming them as the panel labels them. Both availability lines are the site's
// sentence (ds.availability), without the delivery time the package's names, which the content rules keep off the site.
// The save toggle saves Highline in the route's form: it leads to "#", its image served (demo/props/info-panel.ts), so
// nothing it saves reaches a page loaded after this one. Each panel names Highline in a paragraph styled as the h1 (the
// panel's preview option `heading`), where the model page's panel writes its h1, so that the page keeps one h1, its
// own.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { InfoPanel } from "@/components/ui/InfoPanel";
import { infoPanelProps } from "../demo/props/info-panel";
import { highline } from "../demo/records";
import { Column, DemoTitle, gap, languageName, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

/** What the panel's two enquiry actions do on this page, by the labels the panel gives them. */
function EnquiryNote({ ask, visit }: { readonly ask: string; readonly visit: string }): ReactElement {
  return (
    <p className="ad-caption" style={{ marginTop: gap(16) }}>
      «{ask}» and «{visit}» are the system&apos;s enquiry actions: this page has no enquiry form, so here they do nothing.
    </p>
  );
}

export function InfoPanelPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("tpl.infoPanel");
  const props = infoPanelProps([highline, { lang }]);
  const language = languageName(lang);
  const note = <EnquiryNote ask={t("askAbout", { name: props.actionName ?? props.name })} visit={ds("visit")} />;
  return (
    <PreviewMain name="info-panel" locale={lang}>
      <div className="ad-cols">
        <Column span={5}>
          <DemoTitle>{language} · as on the model page (sticky beside the gallery on desktop)</DemoTitle>
          <InfoPanel {...props} heading="p" />
          {note}
        </Column>
        <Column span={5} start={7}>
          <DemoTitle>{language}</DemoTitle>
          <InfoPanel {...props} heading="p" />
          {note}
        </Column>
      </div>
    </PreviewMain>
  );
}
