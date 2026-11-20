// The enquiry form's text fields (tpl.enquiryForm's field(); 30-accessibility.md, Forms): a visible label, «(προαιρετικό)»
// after an optional one's, a hint under the label when the field has one, the input or the message's textarea, then
// the field's error line, hidden until a check finds a problem. Name, email and phone carry autocomplete values. A
// required field carries aria-invalid while it shows an error and names its hint and error in aria-describedby
// (form-state.ts, describedBy). The error line is the Feedback port's FieldError with the state the form gives it:
// hidden, and empty until its first message. The site's form (step 8) gives every field its longest length (maxlength,
// lib/mail/rules.ts), what was entered before a submit made without scripts, and a check to the optional fields too.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { FieldError } from "@/components/ds/Feedback";
import { describedBy, type FieldState } from "./form-state";
import type { FieldCheck } from "./field-check";

export interface FieldMessageProps {
  /** The id the field names in aria-describedby. */
  readonly id: string;
  /** The field's check; an optional field has none and its line stays hidden and empty. */
  readonly state?: FieldState;
}

/** A field's error line: the alert icon and the message that says how to fix the problem. */
export function FieldMessage({ id, state }: FieldMessageProps): ReactElement {
  return <FieldError id={id} message={state?.message ?? ""} hidden={state?.invalid !== true} />;
}

export interface TextFieldProps {
  /** The field's id; its hint and error take it with -hint and -error, as the template names them. */
  readonly id: string;
  /** The name the form's data gives the value. */
  readonly name: string;
  readonly label: string;
  /** An input's type; none with `multiline`. */
  readonly type?: "text" | "email" | "tel";
  /** The message's textarea. */
  readonly multiline?: boolean;
  readonly optional?: boolean;
  /** A line under the label, such as where a reply goes. */
  readonly hint?: string;
  readonly autoComplete?: "name" | "email" | "tel";
  /** The field's first text. */
  readonly defaultValue?: string;
  /** The longest the field may be; the system's form sets none. */
  readonly maxLength?: number;
  /** The field's check: a required field's in the system's form, every field's in the site's. */
  readonly check?: FieldCheck;
}

export function TextField(props: TextFieldProps): ReactElement {
  const { id, name, label, type = "text", multiline = false, optional = false, hint, autoComplete, defaultValue, maxLength, check } = props;
  const t = useTranslations("tpl.enquiryForm");
  const [hintId, errorId] = [`${id}-hint`, `${id}-error`];
  const control = {
    id,
    name,
    "aria-describedby": describedBy(hint === undefined ? [] : [hintId], errorId, check?.state),
    "aria-invalid": check?.state.invalid ? ("true" as const) : undefined,
    ...(maxLength === undefined ? {} : { maxLength }),
  };
  return (
    <div className="ad-field">
      <label className="ad-field__label" htmlFor={id}>
        {label}
        {optional && (
          <>
            {" "}
            <span className="ad-field__opt">{t("optional")}</span>
          </>
        )}
      </label>
      {hint !== undefined && (
        <p className="ad-field__hint" id={hintId}>
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea className="ad-textarea" {...control} defaultValue={defaultValue} onChange={check?.onChange} onBlur={check?.onBlur} />
      ) : (
        <input className="ad-input" type={type} autoComplete={autoComplete} {...control} defaultValue={defaultValue} onChange={check?.onChange} onBlur={check?.onBlur} />
      )}
      <FieldMessage id={errorId} state={check?.state} />
    </div>
  );
}
