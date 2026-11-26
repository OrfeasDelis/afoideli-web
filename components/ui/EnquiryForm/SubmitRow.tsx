// The enquiry form's submit row (tpl.enquiryForm): the large primary button with its spinner, then the caption that
// says the demonstration form sends nothing, «Δοκιμαστική φόρμα: δεν αποστέλλεται τίποτα.». While the form is busy the
// button reads «Αποστολή…» (aria-busy shows the spinner) and is marked aria-disabled, which the stylesheet draws as a
// disabled button, where the original bindForms sets disabled: focus stays on the button, which a disabled one would
// lose. The site's form writes its own caption: that nothing is sent where the site has no mail settings, and none
// where it sends.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/Button";

export interface SubmitRowProps {
  /** The demonstration is waiting, or the site's form is sending. */
  readonly busy: boolean;
  /** The caption beside the button: the demonstration's when not given, none for null. */
  readonly note?: string | null;
}

export function SubmitRow({ busy, note }: SubmitRowProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  const caption = note === undefined ? t("demoNote") : note;
  return (
    <div className="ad-btnrow">
      <Button type="submit" variant="primary" size="lg" busy={busy} behaviour={busy ? { "aria-disabled": "true" } : undefined}>
        <span>{t(busy ? "sending" : "submit")}</span>
      </Button>
      {caption === null ? null : <span className="ad-caption">{caption}</span>}
    </div>
  );
}
