// The enquiry form's submit row (tpl.enquiryForm): the large primary button with the system's spinner, then the caption
// that says the demonstration form sends nothing, «Δοκιμαστική φόρμα: δεν αποστέλλεται τίποτα.» (CLAUDE.md, content
// rules). While the demonstration waits the button is busy («Αποστολή…», aria-busy shows the spinner) and marked
// aria-disabled, which bundle.css draws as it draws a disabled button, where bindForms sets disabled: state stays in
// aria-* (SITE_PLAN.md 4.4, step 1.9) and focus stays on the button.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";

export interface SubmitRowProps {
  /** The demonstration is waiting. */
  readonly busy: boolean;
}

export function SubmitRow({ busy }: SubmitRowProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  return (
    <div className="ad-btnrow">
      <Button type="submit" variant="primary" size="lg" busy={busy} behaviour={busy ? { "aria-disabled": "true" } : undefined}>
        <span>{t(busy ? "sending" : "submit")}</span>
      </Button>
      <span className="ad-caption">{t("demoNote")}</span>
    </div>
  );
}
