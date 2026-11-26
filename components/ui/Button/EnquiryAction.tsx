// An enquiry action: the buttons the original templates write for bundle.js to wire (data-ad-enquire: the showroom
// card's «Κλείστε ραντεβού», the composition's «Συζητήστε το έργο σας», a document's «Αίτημα»). On the site each is a
// link to the enquiry form, #enquiry on a page that carries one and Contact with the request preset elsewhere, so that
// it works without scripting; the form, not this link, sets the request type and attaches the record. Without the
// form's address it is a plain button, as the original previews show it.
import type { ReactElement } from "react";
import { Button, type ButtonBaseProps } from "./Button";

export interface EnquiryActionProps extends ButtonBaseProps {
  /** The enquiry form's final address, as the view gives it; without one, a plain button. */
  readonly enquiryHref?: string;
}

export function EnquiryAction({ enquiryHref, ...button }: EnquiryActionProps): ReactElement {
  return enquiryHref === undefined ? <Button {...button} /> : <Button {...button} href={enquiryHref} />;
}
