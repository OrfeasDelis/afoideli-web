"use server";
// The enquiry forms' Server Action (step 8; D-04, R-26): what every form on the site posts to, with its page's scripts or
// without them. It hands lib/mail/enquiry.ts the request's client address (lib/security/client-address.ts, the last
// X-Forwarded-For entry, which npm run serve's front proxy sets), its Referer and host, the mail settings of this
// server's environment (lib/env.ts), the showrooms and the consent line from content, and the SMTP transport. The
// limits are kept per server process, on globalThis so that every copy of this module shares them. It is reached only
// through the page's own address, so the site password (proxy.ts) and the page policy cover it as they cover the page.
// "use server" keeps the module on the server: a page's scripts hold a reference to the action, never its code. The
// content layer is loaded when a request comes, so that rendering a form (and the tests that render pages) does not
// load it for the action's sake.
import { headers } from "next/headers";
import { getEnv } from "@/lib/env";
import { handleEnquiry, type EnquirySite } from "@/lib/mail/enquiry";
import { MAIL_WORDS } from "@/lib/mail/enquiry-mail";
import { createEnquiryLimits, type EnquiryLimits } from "@/lib/mail/limits";
import type { EnquiryResult } from "@/lib/mail/result";
import { smtpTransport } from "@/lib/mail/transport";
import { clientAddress } from "@/lib/security/client-address";
import { consentSentence } from "./enquiry-consent";

const LIMITS = Symbol.for("afoideli.enquiry.limits");

function processLimits(): EnquiryLimits {
  const store = globalThis as typeof globalThis & { [LIMITS]?: EnquiryLimits };
  store[LIMITS] ??= createEnquiryLimits();
  return store[LIMITS];
}

async function enquirySite(): Promise<EnquirySite> {
  const { getSite, listShowrooms } = await import("@/lib/content");
  const [el, showrooms] = await Promise.all([getSite("el"), listShowrooms("el")]);
  return {
    url: getEnv().SITE_URL,
    showrooms: new Map(showrooms.items.map((room) => [room.id, room.name])),
    consent: { el: consentSentence("el"), en: consentSentence("en") },
    sender: `${MAIL_WORDS.sender} ${el.company.name}`,
  };
}

export async function sendEnquiry(_previous: EnquiryResult, data: FormData): Promise<EnquiryResult> {
  const request = await headers();
  return handleEnquiry(
    data,
    { address: clientAddress(request), referer: request.get("referer"), host: request.get("x-forwarded-host") ?? request.get("host") },
    {
      mail: getEnv().MAIL,
      transport: smtpTransport,
      limits: processLimits(),
      site: enquirySite,
      now: Date.now,
      // A send's failure, by its stage and code: never a word of the request (lib/mail/enquiry.ts).
      log: (line) => console.error(line),
    },
  );
}
