// The unknown-availability notice, after the original Feedback preview and info panel: neutral, not an error. Its
// sentence is the brand book's, «Η διαθεσιμότητα επιβεβαιώνεται με το αίτημά σας.», which messages hold in place of the
// original's: that one also promises a lead time, and the content rules forbid promises the business has not confirmed
// (messages/register.json, availability).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Notice } from "./Notice";

export function AvailabilityNotice(): ReactElement {
  const t = useTranslations("ds");
  return <Notice>{t("availability")}</Notice>;
}
