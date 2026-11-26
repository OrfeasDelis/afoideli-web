// The enquiry form's consent box, after the original template (tpl.enquiryForm): the box sits inside its label,
// followed by the consent line and the box's error line. The line is content, not interface, since it states how the
// business uses a visitor's details: the page passes it, as words and, once a privacy page exists, the link to it. The
// box names its error line in aria-describedby from the start, as the original template writes it.
import { Fragment, type ReactElement } from "react";
import { InlineLink } from "@/components/ui/Button";
import { describedBy } from "./form-state";
import { FieldMessage } from "./TextField";
import type { ConsentPart } from "./types";
import type { FieldCheck } from "./field-check";

export interface ConsentFieldProps {
  readonly id: string;
  readonly consent: readonly ConsentPart[];
  readonly check: FieldCheck;
  /** Ticked from the start: the site's form, on a page rendered after a submit made without scripts. */
  readonly defaultChecked?: boolean;
}

export function ConsentField({ id, consent, check, defaultChecked }: ConsentFieldProps): ReactElement {
  const errorId = `${id}-error`;
  return (
    <div className="ad-field">
      <label className="ad-consent">
        <input
          type="checkbox"
          name="consent"
          id={id}
          aria-describedby={describedBy([errorId], errorId, check.state)}
          aria-invalid={check.state.invalid ? "true" : undefined}
          onChange={check.onChange}
          onBlur={check.onBlur}
          {...(defaultChecked === undefined ? {} : { defaultChecked })}
        />
        <span>
          {consent.map((part, index) => (
            <Fragment key={index}>{typeof part === "string" ? part : <InlineLink href={part.href}>{part.label}</InlineLink>}</Fragment>
          ))}
        </span>
      </label>
      <FieldMessage id={errorId} state={check.state} />
    </div>
  );
}
