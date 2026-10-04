// The system's inline field error (Feedback preview; the enquiry form's .ad-field__error in bundle.js): the alert icon
// and a message that says how to fix the problem, under the field. The field names it in aria-describedby and marks
// itself aria-invalid. In the form it waits hidden and empty until a check finds a problem (step 1.9: the form gives it
// hidden and the current message).
import type { ReactElement } from "react";
import { Icon } from "@/components/ds/Icon";

export interface FieldErrorProps {
  /** The id the field's aria-describedby names. */
  readonly id: string;
  /** The message, in the page's language; "" while the field has none. */
  readonly message: string;
  /** Hidden while the field shows no error. */
  readonly hidden?: boolean;
}

export function FieldError({ id, message, hidden }: FieldErrorProps): ReactElement {
  return (
    <p className="ad-field__error" id={id} hidden={hidden}>
      <Icon name="alert" />
      <span>{message}</span>
    </p>
  );
}
