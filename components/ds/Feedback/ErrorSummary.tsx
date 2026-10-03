// The system's error summary (Feedback preview; the enquiry form's .ad-notice--error in bundle.js): the error notice
// with the form's title for it, «Ελέγξτε τα παρακάτω:», and one link per problem to the field that has it. Each message
// says how to fix the problem. Taking focus after a failed submit is the form's behaviour (step 1.9).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { InlineLink } from "@/components/ds/Button";
import { Notice } from "./Notice";

/** One problem: the link to its field (#field-id) and the message, in the page's language. */
export interface ErrorSummaryItem {
  readonly href: string;
  readonly message: string;
}

export interface ErrorSummaryProps {
  readonly errors: readonly ErrorSummaryItem[];
}

export function ErrorSummary({ errors }: ErrorSummaryProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  return (
    <Notice tone="error" title={t("errorSummaryTitle")}>
      <ul>
        {errors.map((error) => (
          <li key={`${error.href} ${error.message}`}>
            <InlineLink href={error.href}>{error.message}</InlineLink>
          </li>
        ))}
      </ul>
    </Notice>
  );
}
