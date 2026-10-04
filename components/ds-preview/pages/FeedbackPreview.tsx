// The Feedback preview (design-system/vendor/components/Feedback/preview.html): the error summary, a confirmation, the
// demo status, unknown availability, an inline field error and the toast as previews draw it, two to a row. The
// form's words come from messages in the page's language; the confirmation's and the demo status's sentences are the
// preview's own, in its Greek. Unknown availability shows the site's sentence (ds.availability): the preview's mentions
// a delivery time, a promise that awaits the client's confirmation (DECISIONS.md 1.6).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { AvailabilityNotice, ErrorSummary, FieldError, Notice } from "@/components/ds/Feedback";
import { InlineToast } from "@/components/ds/Toast";
import { Across, PreviewMain, StateCell } from "../parts";
import type { PreviewPageProps } from "../types";

/** The preview's own sentences for a confirmation and a demo status. */
const PREVIEW_COPY = {
  received: "Το αίτημά σας καταχωρίστηκε.",
  reply: "Θα σας απαντήσουμε στο email που δηλώσατε.",
  demo: "Σε κανονική λειτουργία θα λαμβάνατε επιβεβαίωση στο email σας.",
} as const;

function FieldErrorCell(): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  return (
    <div className="ad-field">
      <label className="ad-field__label" htmlFor="fx">
        {t("email")}
      </label>
      <input className="ad-input" id="fx" type="email" defaultValue="orfeas@" aria-invalid="true" aria-describedby="fx-e" />
      <FieldError id="fx-e" message={t("errorEmail")} />
    </div>
  );
}

export function FeedbackPreview({ locale }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("tpl.enquiryForm");
  return (
    <PreviewMain name="feedback" locale={locale}>
      <Across
        count={2}
        cells={[
          <StateCell key="summary" label="Error summary · red border, icon and words (never colour alone)">
            <ErrorSummary errors={[{ href: "#", message: t("errorEmail") }, { href: "#", message: t("errorConsent") }]} />
          </StateCell>,
          <StateCell key="confirmation" label="Confirmation · blue-teal, check icon">
            <Notice tone="success" title={PREVIEW_COPY.received}>
              <p>{PREVIEW_COPY.reply}</p>
            </Notice>
          </StateCell>,
          <StateCell key="demo" label="Demo status · used in this draft wherever an action would send data">
            <Notice title={t("demoResult")}>
              <p>{PREVIEW_COPY.demo}</p>
            </Notice>
          </StateCell>,
          <StateCell key="availability" label="Unknown availability · neutral, not an error">
            <AvailabilityNotice />
          </StateCell>,
          <StateCell key="field" label="Inline field error">
            <FieldErrorCell />
          </StateCell>,
          <StateCell key="toast" label="Toast · added to list (polite live region, 2.6s)">
            <InlineToast text={`${ds("addedToast")}: Pierre Vive`} />
          </StateCell>,
        ]}
      />
    </PreviewMain>
  );
}
