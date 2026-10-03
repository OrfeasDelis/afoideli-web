// The system's inline field error (Feedback preview; the enquiry form's .ad-field__error in bundle.js): the alert icon
// and a message that says how to fix the problem, under the field. The field names it in aria-describedby and marks
// itself aria-invalid; showing and hiding the message as the visitor types is the form's behaviour (step 1.9).
import type { ReactElement } from "react";
import { Icon } from "@/components/ds/Icon";

export interface FieldErrorProps {
  /** The id the field's aria-describedby names. */
  readonly id: string;
  /** The message, in the page's language. */
  readonly message: string;
}

export function FieldError({ id, message }: FieldErrorProps): ReactElement {
  return (
    <p className="ad-field__error" id={id}>
      <Icon name="alert" />
      <span>{message}</span>
    </p>
  );
}
