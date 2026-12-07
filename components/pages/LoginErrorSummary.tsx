"use client";
// The password page's error summary (LoginView): Feedback's ErrorSummary with the page's one problem, the password's. The
// page is itself the answer to a failed submit, so the summary takes focus as the page loads (autofocus, which the
// browser honours with scripts off too), and its link moves focus to the field, as the enquiry form's summary does.
import type { ReactElement } from "react";
import { ErrorSummary } from "@/components/ui/Feedback";

export interface LoginErrorSummaryProps {
  /** The password field's id, which the summary's link names. */
  readonly fieldId: string;
  /** What went wrong and how to put it right, in the page's language. */
  readonly message: string;
}

export function LoginErrorSummary({ fieldId, message }: LoginErrorSummaryProps): ReactElement {
  return (
    <ErrorSummary
      errors={[{ href: `#${fieldId}`, message }]}
      tabIndex={-1}
      autoFocus
      onFollow={(event) => {
        event.preventDefault();
        event.currentTarget.ownerDocument.getElementById(fieldId)?.focus();
      }}
    />
  );
}
