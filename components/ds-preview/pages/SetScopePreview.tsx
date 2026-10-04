// The SetScope preview (design-system/vendor/components/SetScope/preview.html): what Dave Cabinet Highline includes,
// needs separately and only shows in its photograph, from the Kronos journal, beside the preview's labelled template for
// a faucet, which states no product fact, and its note.
import type { ReactElement } from "react";
import { Notice } from "@/components/ds/Feedback";
import { SetScope } from "@/components/ds/SetScope";
import { required } from "../demo/data";
import { scopeProps } from "../demo/props/scope";
import { highline } from "../demo/records";
import { Column, DemoTitle, gap, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

/** The preview's faucet structure: a labelled template, in brackets, with no product facts. */
const FAUCET = {
  included: [{ el: "[Ορατό τμήμα: στόμιο και χειριστήριο]" }],
  separate: [{ el: "[Εντοιχιζόμενο σώμα: απαιτείται, με δικό του κωδικό]" }, { el: "[Βαλβίδα αποχέτευσης, εφόσον τη δηλώνει ο κατασκευαστής]" }],
  shown: [{ el: "[Νιπτήρας και πάγκος της φωτογραφίας]" }],
};

export function SetScopePreview({ locale: lang }: PreviewPageProps): ReactElement {
  return (
    <PreviewMain name="set-scope" locale={lang}>
      <div className="ad-cols">
        <Column span={6}>
          <DemoTitle>Real data · Dave Cabinet Highline (Kronos journal 2026)</DemoTitle>
          <SetScope {...scopeProps([required(highline.scope, "highline scope"), { lang }])} />
        </Column>
        <Column span={6}>
          <DemoTitle>Faucet structure · labelled template, no product facts</DemoTitle>
          <SetScope {...scopeProps([FAUCET, { lang }])} />
          <div style={{ marginTop: gap(24) }}>
            <Notice>
              Template only. No supplied source documents concealed parts for a specific faucet (afoideli.gr lists Fantini Nostromo
              finishes, but no codes or bodies). Fill from the manufacturer sheet; leave a group out when the source is silent.
            </Notice>
          </div>
        </Column>
      </div>
    </PreviewMain>
  );
}
