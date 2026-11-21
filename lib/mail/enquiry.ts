// What happens to an enquiry, from the form's data to the owner's inbox (D-04): nothing is kept, and the visitor is told
// the truth. In order:
//   1. the client address's limits (every request counts, refused or not);
//   2. the data read with the form's rules (lib/mail/request.ts): a request the form does not make is refused whole;
//   3. the honeypot, which only a script fills in, and the token that dates the form (lib/mail/form-token.ts);
//   4. the fields: a broken rule goes back to the form, which says how to fix it;
//   5. with no mail settings (this machine, the review copy), nothing is sent, and the form says so;
//   6. the site's limit on messages sent;
//   7. one email to the addresses of the settings, never to an address from the request, with the visitor's address as
//      Reply-To and nowhere else in a header; "sent" only once the mail server has accepted it.
// The only line this writes to a log is a send's failure, by its stage and code: never a name, an address or a word of
// the request. Everything it needs comes in through EnquiryDeps, so the tests run it with a fake transport and clock.
import type { Locale } from "../content/constants.ts";
import type { MailEnv } from "../env.ts";
import { limitKeyOf } from "../security/client-address.ts";
import { enquirySubject, enquiryText } from "./enquiry-mail.ts";
import { checkFormToken, issueFormToken } from "./form-token.ts";
import type { EnquiryLimits } from "./limits.ts";
import { renderMessage } from "./message.ts";
import { readEnquiry } from "./request.ts";
import type { EnquiryResult, SubmittedValues } from "./result.ts";
import { isSitePath } from "./rules.ts";
import { SmtpError } from "./smtp.ts";
import type { MailTransport } from "./transport.ts";

/** What the site's content gives the email, read once per request. */
export interface EnquirySite {
  /** The site's origin (SITE_URL), for absolute addresses in the email. */
  readonly url: string | null;
  /** Each showroom the form offers: its id and its Greek name. */
  readonly showrooms: ReadonlyMap<string, string>;
  /** Each category a request may be about (Contact opened from Home's empty categories): its id and its Greek label, from the taxonomy. */
  readonly categories: ReadonlyMap<string, string>;
  /** The consent sentence as each language's form shows it. */
  readonly consent: Readonly<Record<Locale, string>>;
  /** The name the email comes from: the site's, never the visitor's. */
  readonly sender: string;
}

export interface EnquiryDeps {
  /** The mail settings, or null when the site has none. */
  readonly mail: MailEnv | null;
  readonly transport: (mail: MailEnv) => MailTransport;
  readonly limits: EnquiryLimits;
  readonly site: () => Promise<EnquirySite>;
  readonly now: () => number;
  /** The token key; this process's own when not given. */
  readonly tokenKey?: Buffer;
  /** Where a send's failure is noted, without a word of the request. */
  readonly log: (line: string) => void;
}

/** What the request itself says about where it came from, beside its data. */
export interface RequestFacts {
  /** The client's address (lib/security/client-address.ts). */
  readonly address: string;
  /** The Referer header: the page's address when the form was sent without the page's scripts. */
  readonly referer: string | null;
  /** The host the request was made to (X-Forwarded-Host, else Host), to read only a Referer from this site. */
  readonly host: string | null;
}

/** What the visitor entered, read leniently for a form that is answered before its data is checked. */
function enteredValues(data: FormData): SubmittedValues {
  const text = (key: string): string => {
    const value = data.get(key);
    return typeof value === "string" ? value : "";
  };
  return {
    type: text("type"),
    showroom: text("showroom"),
    role: text("role"),
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    area: text("area"),
    message: text("message"),
    consent: data.get("consent") === "on",
  };
}

/** The page's path from a Referer of this site, for a form sent without scripts; null for any other. */
export function refererPath(facts: Pick<RequestFacts, "referer" | "host">): string | null {
  if (facts.referer === null || facts.host === null || !URL.canParse(facts.referer)) return null;
  const url = new URL(facts.referer);
  if (url.host !== facts.host || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
  return isSitePath(url.pathname) ? url.pathname : null;
}

/** The failure's stage and code, which say what went wrong without a word of the request. */
function failureNote(error: unknown): string {
  if (error instanceof SmtpError) return `enquiry: not sent: the mail server failed at ${error.stage}${error.code === null ? "" : ` (${error.code})`}`;
  return `enquiry: not sent: ${error instanceof Error ? error.name : "unknown error"}`;
}

export async function handleEnquiry(data: FormData, facts: RequestFacts, deps: EnquiryDeps): Promise<EnquiryResult> {
  const now = deps.now();
  if (!deps.limits.fromAddress(limitKeyOf(facts.address))) return { outcome: "limited", values: enteredValues(data) };
  const site = await deps.site();
  const read = readEnquiry(data, new Set(site.showrooms.keys()), new Set(site.categories.keys()));
  if (read.kind === "malformed") return { outcome: "refused" };
  const values = read.kind === "ok" ? enteredValues(data) : read.values;
  if (read.trap !== "") return { outcome: "refused", values };
  const age = checkFormToken(read.token, now, deps.tokenKey);
  if (age === "early") return { outcome: "early", values };
  if (age === "expired") return { outcome: "expired", values, token: issueFormToken(now, deps.tokenKey) };
  if (read.kind === "invalid") return { outcome: "invalid", problems: read.problems, values };
  if (deps.mail === null) return { outcome: "unconfigured", values };
  if (!deps.limits.toSend()) return { outcome: "busy", values };

  const { request } = read;
  const page = request.page ?? refererPath(facts);
  const text = enquiryText(
    { ...request, page },
    {
      siteUrl: site.url,
      showroomName: (id) => site.showrooms.get(id) ?? null,
      categoryName: (id) => site.categories.get(id) ?? null,
      consent: site.consent[request.lang],
      receivedAt: new Date(now),
    },
  );
  const message = renderMessage({
    from: { address: deps.mail.ENQUIRY_FROM, name: site.sender },
    to: deps.mail.ENQUIRY_TO,
    replyTo: request.email,
    subject: enquirySubject(request),
    text,
    date: new Date(now),
  });
  try {
    await deps.transport(deps.mail).send({ from: deps.mail.ENQUIRY_FROM, to: deps.mail.ENQUIRY_TO }, message);
  } catch (error) {
    deps.log(failureNote(error));
    return { outcome: "failed", values };
  }
  return { outcome: "sent", sent: { type: request.type, items: request.items.map((item) => item.label) } };
}
