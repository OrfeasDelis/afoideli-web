// A checked field's check, for its control: its state, and the handlers that check it again (as the original
// bundle.js's bindForms does: an error clears as soon as the field is fixed, and is checked again when the field is
// left). The demonstration form checks its three required fields with it; the site's form checks every field.
import type { ChangeEvent, FocusEvent } from "react";
import type { FieldState } from "./form-state";

export type CheckedControl = HTMLInputElement | HTMLTextAreaElement;

export interface FieldCheck {
  readonly state: FieldState;
  readonly onChange: (event: ChangeEvent<CheckedControl>) => void;
  readonly onBlur: (event: FocusEvent<CheckedControl>) => void;
}
