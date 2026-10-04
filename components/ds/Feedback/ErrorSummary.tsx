// The system's error summary (Feedback preview; the enquiry form's .ad-notice--error in bundle.js): the error notice
// with the form's title for it, «Ελέγξτε τα παρακάτω:», and one link per problem to the field that has it. Each message
// says how to fix the problem. In the form it waits hidden, takes focus after a failed submit, and its links move focus
// to their field (step 1.9: the form gives it hidden, tabIndex, ref and onFollow).
import { useTranslations } from "next-intl";
import type { MouseEvent, ReactElement, Ref } from "react";
import { InlineLink } from "@/components/ds/Button";
import { Notice } from "./Notice";

/** One problem: the link to its field (#field-id) and the message, in the page's language. */
export interface ErrorSummaryItem {
  readonly href: string;
  readonly message: string;
}

export interface ErrorSummaryProps {
  readonly errors: readonly ErrorSummaryItem[];
  /** Hidden until a failed submit. */
  readonly hidden?: boolean;
  /** -1 where the form moves focus to it after a failed submit. */
  readonly tabIndex?: -1;
  /** The element, for the form that moves focus to it. */
  readonly ref?: Ref<HTMLDivElement>;
  /** A click on a problem's link, for the form that moves focus to the field itself. */
  readonly onFollow?: (event: MouseEvent<HTMLAnchorElement>, error: ErrorSummaryItem) => void;
}

export function ErrorSummary({ errors, hidden, tabIndex, ref, onFollow }: ErrorSummaryProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  return (
    <Notice tone="error" title={t("errorSummaryTitle")} hidden={hidden} tabIndex={tabIndex} ref={ref}>
      <ul>
        {errors.map((error) => (
          <li key={`${error.href} ${error.message}`}>
            <InlineLink href={error.href} onClick={onFollow && ((event) => onFollow(event, error))}>
              {error.message}
            </InlineLink>
          </li>
        ))}
      </ul>
    </Notice>
  );
}
