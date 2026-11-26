// An enquiry action (SITE_PLAN.md 1.3 and 3.9): the buttons the system's templates write for bundle.js to wire
// (data-ad-enquire: the showroom card's «Κλείστε ραντεβού», the composition's «Συζητήστε το έργο σας», a document's
// «Αίτημα»). On the site each is a link to the enquiry form, #enquiry on a page that carries one and Contact with the
// request preset elsewhere, so that it works without scripting; setting the request type and attaching the record are
// the enquiry flows' behaviour (step 8). Without the form's address it is the system's button, as the previews show it.
import type { ReactElement } from "react";
import { Button, type ButtonBaseProps } from "./Button";

export interface EnquiryActionProps extends ButtonBaseProps {
  /** The enquiry form's final address, as the view gives it; without one, the system's button. */
  readonly enquiryHref?: string;
}

export function EnquiryAction({ enquiryHref, ...button }: EnquiryActionProps): ReactElement {
  return enquiryHref === undefined ? <Button {...button} /> : <Button {...button} href={enquiryHref} />;
}
