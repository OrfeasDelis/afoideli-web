"use server";
// The enquiry forms' Server Action: what every form on the site posts to, with its page's scripts or without them. By
// the owner's decision an enquiry goes by email to his inbox, and nothing is kept. It hands lib/mail/enquiry.ts the
// request's client address (lib/security/client-address.ts, the last X-Forwarded-For entry, which npm run serve's front
// proxy sets; no other header is read, since the form names its page in a field of its own, so a form sent without
// scripts from a browser that sends no Referer still names it), the mail settings of this server's environment
// (lib/env.ts), the showrooms, the consent line and the categories (taxonomy) from content, the lookup of the site's
// pages that names every attached item from content (enquiry-pages.ts), and the SMTP transport. The limits are kept per
// server process, on globalThis so that every copy of this module shares them. It is reached only through the page's
// own address, so the site password (proxy.ts) and the page policy cover it as they cover the page.
// "use server" keeps the module on the server: a page's scripts hold a reference to the action, never its code. The
// content layer is loaded when a request comes, so that rendering a form (and the tests that render pages) does not
// load it for the action's sake.
import { headers } from "next/headers";
import { getEnv } from "@/lib/env";
import { hidesVisitors, LOOPBACK_WARNING, NONE_SEEN, seenAfter, type AddressesSeen } from "@/lib/mail/address-warning";
import { handleEnquiry, type EnquirySite } from "@/lib/mail/enquiry";
import { MAIL_WORDS } from "@/lib/mail/enquiry-mail";
import { createSpentTokens, type SpentTokens } from "@/lib/mail/form-token";
import { createEnquiryLimits, type EnquiryLimits } from "@/lib/mail/limits";
import type { EnquiryResult } from "@/lib/mail/result";
import { smtpTransport } from "@/lib/mail/transport";
import { clientAddress } from "@/lib/security/client-address";
import { consentText, privacyLink } from "./enquiry-consent";
import { siteTranslator } from "./messages";

const LIMITS = Symbol.for("afoideli.enquiry.limits");
const SEEN = Symbol.for("afoideli.enquiry.addresses-seen");

/**
 * Once per server process: the first requests all came from this machine while the site's address is not this machine's,
 * so a reverse proxy hides the visitors and the limits count them as one (lib/mail/address-warning.ts).
 */
function warnIfHidden(address: string, siteUrl: string | null): void {
  const store = globalThis as typeof globalThis & { [SEEN]?: AddressesSeen };
  store[SEEN] = seenAfter(store[SEEN] ?? NONE_SEEN, hidesVisitors(address, siteUrl));
  if (store[SEEN].warn) console.warn(LOOPBACK_WARNING);
}

const SPENT = Symbol.for("afoideli.enquiry.spent-tokens");

/** The tokens this process has sent with (lib/mail/form-token.ts), shared like the limits. */
function processSpent(): SpentTokens {
  const store = globalThis as typeof globalThis & { [SPENT]?: SpentTokens };
  store[SPENT] ??= createSpentTokens();
  return store[SPENT];
}

function processLimits(): EnquiryLimits {
  const store = globalThis as typeof globalThis & { [LIMITS]?: EnquiryLimits };
  store[LIMITS] ??= createEnquiryLimits();
  return store[LIMITS];
}

async function enquirySite(): Promise<EnquirySite> {
  const { getPage, getSite, listShowrooms } = await import("@/lib/content");
  const { enquiryCategoryNames } = await import("./enquiry-category");
  const { sitePage } = await import("./enquiry-pages");
  const [el, en, showrooms, privacyEl, privacyEn] = await Promise.all([getSite("el"), getSite("en"), listShowrooms("el"), getPage("el", "privacy"), getPage("en", "privacy")]);
  return {
    url: getEnv().SITE_URL,
    showrooms: new Map(showrooms.items.map((room) => [room.id, room.name])),
    categories: enquiryCategoryNames(),
    consent: {
      el: consentText(el.enquiry.consent, privacyLink(privacyEl, siteTranslator("el", "ds")("privacy"))),
      en: consentText(en.enquiry.consent, privacyLink(privacyEn, siteTranslator("en", "ds")("privacy"))),
    },
    sender: `${MAIL_WORDS.sender} ${el.company.name}`,
    resolve: sitePage,
  };
}

export async function sendEnquiry(_previous: EnquiryResult, data: FormData): Promise<EnquiryResult> {
  // The argument's type is TypeScript's word only: a crafted request can hand the action a string, a number or an
  // object. Anything but form data is not the form's, and is refused without a word more.
  if (!((data as unknown) instanceof FormData)) return { outcome: "refused" };
  const request = await headers();
  const address = clientAddress(request);
  warnIfHidden(address, getEnv().SITE_URL);
  return handleEnquiry(
    data,
    { address },
    {
      mail: getEnv().MAIL,
      transport: smtpTransport,
      limits: processLimits(),
      spent: processSpent(),
      site: enquirySite,
      now: Date.now,
      // A send's failure, by its stage and code: never a word of the request (lib/mail/enquiry.ts).
      log: (line) => console.error(line),
    },
  );
}
