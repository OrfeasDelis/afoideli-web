// What the site's form shows after a submit (step 8, D-04): the action's answer (lib/mail/result.ts), or, when the call
// never reached an answer, what the browser can tell of it. The action never answers «changed»: only the browser knows
// that its page came from an earlier build of the site, whose action the server no longer recognises (round 17, wave 9,
// the owner's answer of 23 November: "A notice of its own, as worded"). Next.js's client says so with an
// UnrecognizedActionError, which unstable_isUnrecognizedActionError recognises; any other failure on the way (the
// visitor's connection, a server error) reads as not sent.
import { unstable_isUnrecognizedActionError } from "next/navigation";
import type { EnquiryOutcome, EnquiryResult } from "@/lib/mail/result";

/** The action's outcomes, and «changed»: the page was opened before the site was updated; nothing was sent. */
export type FormOutcome = EnquiryOutcome | "changed";

export interface FormResult extends Omit<EnquiryResult, "outcome"> {
  readonly outcome: FormOutcome;
}

/** A call that never reached an answer: not sent, the visitor's entries kept in the form. */
export const NOT_SENT: FormResult = Object.freeze({ outcome: "failed" });

/** A call the server did not recognise: the page is older than the site; nothing was sent, the entries are kept. */
export const CHANGED: FormResult = Object.freeze({ outcome: "changed" });

/** What a call that failed on its way reads as: the page older than the site, or not sent. */
export function unanswered(error: unknown): FormResult {
  return unstable_isUnrecognizedActionError(error) ? CHANGED : NOT_SENT;
}
