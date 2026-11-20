// What makes a form of the site the site's own, which sends (step 8, D-04): the Server Action, a token dated now
// (lib/mail/form-token.ts), whether this server has mail settings, and the page's language. Called while the page renders
// on the server, once per request: pages are rendered per request (round 16), so every form gets a fresh token. And what
// the frame gives every form on the page (EnquirySiteProvider, in components/prototype/Shell.tsx): each showroom's phones
// and the company's email address from content, for a visitor whose request was not sent, and the consent line from
// content, linking the Privacy page once that page has the owner's notice (R-34, R-35). Server code: it reads the
// environment and signs with node:crypto, which no page's scripts can load.
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import type { EnquiryLive, EnquirySite } from "@/components/ds/EnquiryForm";
import type { LinkView } from "@/components/ds/types";
import type { ShowroomView, SiteView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { getEnv } from "@/lib/env";
import { issueFormToken } from "@/lib/mail/form-token";
import { sendEnquiry } from "./enquiry-action";
import { consentParts } from "./enquiry-consent";

export { privacyLink } from "./enquiry-consent";

export function liveEnquiry(lang: Locale): EnquiryLive {
  return { action: sendEnquiry, token: issueFormToken(Date.now()), sending: getEnv().MAIL !== null, lang };
}

export function enquirySite(site: SiteView, showrooms: readonly ShowroomView[], privacy: LinkView | null): EnquirySite {
  return {
    contacts: { showrooms: showrooms.map((room) => ({ showroom: room.name, phones: room.phones.map(phoneLink) })), email: emailLink(site.company.email) },
    consent: consentParts(site.enquiry.consent, privacy),
  };
}
