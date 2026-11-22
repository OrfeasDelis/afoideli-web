// What the enquiry action answers the form (lib/mail/action.ts): one outcome, and what the form needs to say it. Pure and
// serializable, so that it crosses from the server to the form, and so that the page rendered after a submit made
// without JavaScript starts from it. The form's words for each outcome are messages (site.enquiry); the server sends
// codes, never sentences, so the answer reads in the page's language.
import type { EnquiryType, FieldProblem } from "./rules.ts";

/**
 * - idle: nothing sent yet.
 * - sent: the mail server accepted the message.
 * - invalid: a field breaks a rule (problems says which and why).
 * - unconfigured: the site has no mail settings (this machine, review): nothing was sent.
 * - failed: the mail server could not be reached or refused the message.
 * - refused: the request is not one the form makes; nothing more is said.
 * - limited: too many requests from this address lately.
 * - busy: too many requests to the site lately.
 * - early: sent sooner after the page was opened than a person can fill in the form.
 * - expired: the form is older than its token allows, or from before the server restarted (token holds a new one).
 * - unknownItem: an attached item names no record the site serves (a saved item whose page has gone): nothing was sent.
 * - uncertain: the mail server took the whole message and then never answered: it may hold it (note 10 of the review).
 */
export type EnquiryOutcome = "idle" | "sent" | "invalid" | "unconfigured" | "failed" | "refused" | "limited" | "busy" | "early" | "expired" | "unknownItem" | "uncertain";

/** What the visitor had entered, as the form gives it back after a submit that sent nothing. */
export interface SubmittedValues {
  readonly type: string;
  readonly showroom: string;
  readonly role: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly area: string;
  readonly message: string;
  readonly consent: boolean;
}

export interface EnquiryResult {
  readonly outcome: EnquiryOutcome;
  /** invalid: each field refused and why, in the form's order. */
  readonly problems?: readonly FieldProblem[];
  /** Every outcome but sent and idle: what was entered, so a page rendered without JavaScript keeps it. */
  readonly values?: SubmittedValues;
  /** expired, and invalid with an old token (BR-16): a new token for the next submit; sent and busy too. */
  readonly token?: string;
  /** sent: the request type and what was attached, as the confirmation repeats them. */
  readonly sent?: { readonly type: EnquiryType; readonly items: readonly string[] };
}

export const IDLE: EnquiryResult = Object.freeze({ outcome: "idle" });

/** The action as the form calls it: the result before, the form's data, the result after. */
export type EnquiryAction = (previous: EnquiryResult, data: FormData) => Promise<EnquiryResult>;
