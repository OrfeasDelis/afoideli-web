// The system's unknown-availability notice (Feedback preview; the info panel's notice in bundle.js): neutral, not an
// error. Its sentence is the brand book's, «Η διαθεσιμότητα επιβεβαιώνεται με το αίτημά σας.», which messages hold in
// place of the system's: the system's also promises a lead time the client has not confirmed (messages/register.json,
// availability).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Notice } from "./Notice";

export function AvailabilityNotice(): ReactElement {
  const t = useTranslations("ds");
  return <Notice>{t("availability")}</Notice>;
}
