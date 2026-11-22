// What happens to an enquiry, from the form's data to the owner's inbox (D-04): nothing is kept, and the visitor is told
// the truth. In order:
//   1. the client address's limits (every request counts, refused or not), and whether its network has room for another
//      message (looked at, not counted: lib/mail/limits.ts);
//   2. the data read with the form's rules (lib/mail/request.ts): a request the form does not make is refused whole;
//   3. the honeypot, which only a script fills in, and the token's form (lib/mail/form-token.ts);
//   4. the fields: a broken rule goes back to the form, which says how to fix it, before the time (BR-16);
//   4a. the time the token dates the form at: too soon, or too old (then a new token);
//   5. the page and each attached item looked up in the site's content (EnquirySite.resolve): the email writes only the
//      words and addresses content gives them, never words the request carries (finding 2 of the security review); a
//      page the form names that the site does not serve is refused, and an item that names no record is refused with a
//      notice that says so. The page is the form's own field, which the server writes in the form's markup, so a form
//      sent without scripts and without a Referer names it too (follow-up 1 of the re-check); no header names it;
//   6. with no mail settings (this machine, the review copy), nothing is sent, and the form says so;
//   7. the network's and the site's limits on messages sent, then the token, which sends one message: a message is
//      counted in those windows only once it passes every check, and a window with no room spends no token (follow-up 4
//      of the re-check); from the first look to the count nothing waits, so parallel requests cannot pass together;
//   8. one email to the addresses of the settings, never to an address from the request, with the visitor's address as
//      Reply-To and nowhere else in a header; "sent" only once the mail server has accepted it.
// The only line this writes to a log is a send's failure, by its stage and code: never a name, an address or a word of
// the request. Everything it needs comes in through EnquiryDeps, so the tests run it with a fake transport and clock.
import type { Locale } from "../content/constants.ts";
import type { MailEnv } from "../env.ts";
import { enquirySubject, enquiryText } from "./enquiry-mail.ts";
import { checkFormToken, isTokenShaped, issueFormToken, type SpentTokens } from "./form-token.ts";
import type { EnquiryLimits } from "./limits.ts";
import { renderMessage } from "./message.ts";
import { readEnquiry, type AttachedItem, type ItemRef } from "./request.ts";
import type { EnquiryResult, SubmittedValues } from "./result.ts";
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
  /**
   * A path of the site as content serves it, or null: a record's page (with a configurator's query, its selection) with
   * the record's words in Greek and the address the site builds for it; a page of the site's own (Contact) with no words.
   */
  readonly resolve: (path: string) => Promise<SitePage | null>;
}

/** A page of the site as content gives it: the address the site builds, and a record's words (null for a page of the site's own). */
export interface SitePage {
  readonly href: string;
  /**
   * What the page is, whichever language's address names it: its Greek address. An email lists each page once by it,
   * and gives it as the address of an attached item, since the owner reads the email in Greek (BR-26).
   */
  readonly key: string;
  readonly label: string | null;
}

/**
 * Each item as content names it, in the request's order, each page once (follow-up 2 of the security re-check): a copy
 * of an item, the same record from its other language's page, or a saved copy of the page's own record, is written once,
 * where it first came, since a copy adds no word and no address the first does not give. Each at its Greek address,
 * whichever language's page it was attached on (BR-26): an item saved on an English page reached the Greek email with
 * its English address beside the others' Greek ones. Null as soon as one item names no record of the site; the request's
 * limit on items counts every copy it sent (lib/mail/request.ts).
 */
async function attachedItems(items: readonly ItemRef[], page: SitePage | null, resolve: EnquirySite["resolve"]): Promise<readonly AttachedItem[] | null> {
  const found = await Promise.all(items.map(async (item) => (item.kind === "page" || item.href === null ? page : resolve(item.href))));
  const named = items.flatMap((item, index) => {
    const record = found[index];
    return record === null || record === undefined || record.label === null ? [] : [{ kind: item.kind, label: record.label, href: record.key, key: record.key }];
  });
  if (named.length !== items.length) return null;
  return named.filter((item, index) => named.findIndex((other) => other.key === item.key) === index).map(({ kind, label, href }) => ({ kind, label, href }));
}

export interface EnquiryDeps {
  /** The mail settings, or null when the site has none. */
  readonly mail: MailEnv | null;
  readonly transport: (mail: MailEnv) => MailTransport;
  readonly limits: EnquiryLimits;
  /** The tokens this process has sent with: each token sends one message. */
  readonly spent: SpentTokens;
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

/** The failure's stage and code, which say what went wrong without a word of the request. */
function failureNote(error: unknown): string {
  if (error instanceof SmtpError && error.stage === "message" && error.code === null) return "enquiry: may have been sent: the mail server took the message and did not answer";
  if (error instanceof SmtpError) return `enquiry: not sent: the mail server failed at ${error.stage}${error.code === null ? "" : ` (${error.code})`}`;
  return `enquiry: not sent: ${error instanceof Error ? error.name : "unknown error"}`;
}

export async function handleEnquiry(data: FormData, facts: RequestFacts, deps: EnquiryDeps): Promise<EnquiryResult> {
  const now = deps.now();
  if (!deps.limits.fromAddress(facts.address)) return { outcome: "limited", values: enteredValues(data) };
  const site = await deps.site();
  const read = readEnquiry(data, new Set(site.showrooms.keys()), new Set(site.categories.keys()));
  if (read.kind === "malformed") return { outcome: "refused" };
  const values = read.kind === "ok" ? enteredValues(data) : read.values;
  if (read.trap !== "") return { outcome: "refused", values };
  // A value that is no token at all is not the form's: refused, with no new token to send again with.
  if (!isTokenShaped(read.token)) return { outcome: "refused", values };
  const age = checkFormToken(read.token, now, deps.tokenKey);
  // A token too old, or another process's, is renewed once per counted request: no cheaper than loading the page.
  const renewed = age === "expired" ? { token: issueFormToken(now, deps.tokenKey) } : {};
  // The fields first, then the time (round 17, wave 8, BR-16): a form sent too soon that also leaves fields wrong is told
  // what to fix, as one sent later is, where it was told only to wait; sent without scripts, that answer stands in the
  // summary at the top of the form. An old token is renewed with it, so the form fixed sends.
  if (read.kind === "invalid") return { outcome: "invalid", problems: read.problems, values, ...renewed };
  if (age === "early") return { outcome: "early", values };
  if (age === "expired") return { outcome: "expired", values, ...renewed };
  const { request } = read;
  const page = request.page === null ? null : await site.resolve(request.page);
  // The form sends the address of the page it stands on: one the site does not serve is not the form's.
  if (request.page !== null && page === null) return { outcome: "refused", values };
  const items = await attachedItems(request.items, page, site.resolve);
  if (items === null) return { outcome: "unknownItem", values };
  if (deps.mail === null) return { outcome: "unconfigured", values };
  // The network's and the site's windows count what costs the owner something: a message about to be handed to the mail
  // server (follow-up 4). One with no room is refused before its token is taken, so the same form sends later.
  const full = deps.limits.full(facts.address);
  if (full === "network") return { outcome: "limited", values };
  if (full === "site") return { outcome: "busy", values, token: issueFormToken(now, deps.tokenKey) };
  // One message per token (finding 3): a token that already sent one is answered as an old form is.
  if (!deps.spent.take(read.token, now)) return { outcome: "expired", values, token: issueFormToken(now, deps.tokenKey) };
  deps.limits.sending(facts.address);

  const text = enquiryText(
    { ...request, items, page: page?.href ?? null },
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
    // After the whole message was written, a server that closes or stays silent may still hold it (note 10 of the
    // security review): the visitor is told exactly that, and given the phones, so as not to send it twice.
    const uncertain = error instanceof SmtpError && error.stage === "message" && error.code === null;
    return { outcome: uncertain ? "uncertain" : "failed", values, token: issueFormToken(now, deps.tokenKey) };
  }
  return { outcome: "sent", sent: { type: request.type, items: items.map((item) => item.label) }, token: issueFormToken(now, deps.tokenKey) };
}
