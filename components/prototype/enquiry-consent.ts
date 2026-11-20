// The prototype's enquiry forms (round 11, task 2). The design-system preview passes the consent line with its privacy link
// to "#" (demo/props/enquiry-form.ts, which the preview pages and their tests keep unchanged). The prototype has no privacy
// page and SITE_PLAN.md 3.6 item 4 says such links are left out, so a form of the prototype takes the same line without
// the link and the parentheses that held it: the words are the system's, nothing in them leads anywhere or names a page the site lacks. EnquirySection and ContactView use it.
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import type { ConsentPart, EnquiryFormProps } from "@/components/ds/EnquiryForm";
import type { Locale } from "@/lib/content/constants";

/** Where a link part stood, while the line is put together: a character no consent line holds. */
const LINK = "\u0000";

/** The consent line as one run of words: every link part is left out, with the parentheses that held it. */
export function consentWithoutLinks(consent: readonly ConsentPart[]): readonly [string] {
  const line = consent.map((part) => (typeof part === "string" ? part : LINK)).join("");
  return [line.replaceAll(` (${LINK})`, "").replaceAll(LINK, "").replace(/ {2,}/g, " ").trim()];
}

/** EnquiryForm's props for one call of tpl.enquiryForm(options), with a consent line that has no link. */
export function prototypeEnquiryFormProps(args: readonly unknown[]): EnquiryFormProps {
  const props = enquiryFormProps(args);
  return { ...props, consent: consentWithoutLinks(props.consent) };
}

/** The consent line as one sentence, as a form of the prototype shows it in that language: the email quotes it. */
export function consentSentence(lang: Locale): string {
  return consentWithoutLinks(enquiryFormProps([{ lang }]).consent).join("");
}
