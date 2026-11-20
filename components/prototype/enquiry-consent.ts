// The enquiry forms' consent line. The site's comes from content (site/settings.json, enquiry.consent; round 17, R-34): the
// owner's sentence, in both languages, with {privacy} where the Privacy page's link goes. While no Privacy page exists
// the marker is left out with the brackets that held it, so nothing links to a page the site lacks (SITE_PLAN.md 3.6
// item 4); once it exists the marker becomes the link. The forms take the line from the frame (EnquirySiteProvider), the
// email quotes it as the visitor read it. The design-system preview keeps the system's own line, with its link to "#"
// (demo/props/enquiry-form.ts), and a form of the prototype passes the same line without the link as its props' fallback.
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import type { ConsentPart, EnquiryFormProps } from "@/components/ds/EnquiryForm";
import type { LinkView } from "@/components/ds/types";
import type { PrivacyPageView } from "@/lib/content";
import { PRIVACY_MARKER } from "@/lib/content/constants";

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

/** The Privacy page's link, once the page holds a section of the owner's notice; null before. */
export function privacyLink(page: PrivacyPageView | null, label: string): LinkView | null {
  return page === null || page.sections.length === 0 ? null : { href: page.href, label };
}

/** The content's sentence as the form's parts: the Privacy page's link where the marker stands, or no link. */
export function consentParts(sentence: string, privacy: LinkView | null): readonly [ConsentPart, ...ConsentPart[]] {
  const [before = "", ...rest] = sentence.split(PRIVACY_MARKER);
  const after = rest.join(PRIVACY_MARKER);
  const parts: readonly [ConsentPart, ...ConsentPart[]] = [before, { href: privacy?.href ?? "#", label: privacy?.label ?? "" }, after];
  return privacy === null ? consentWithoutLinks(parts) : parts;
}

/** The consent line as one sentence, as the visitor read it: the link's words in its place, or no link. */
export function consentText(sentence: string, privacy: LinkView | null): string {
  return consentParts(sentence, privacy)
    .map((part) => (typeof part === "string" ? part : part.label))
    .join("");
}
