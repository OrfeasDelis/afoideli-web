// The enquiry's fields and the rules each must meet: the same rules in the browser, where the form checks them before it
// sends and says how to fix each problem, and on the server, where the action checks them again and refuses a request
// that breaks any of them (lib/mail/request.ts). Nothing here is repaired: a value is accepted as it is, or refused.
// Pure, with no Node built-ins and no Zod, so that the form's client component imports it, and lib/env.ts reads its
// address rule for the mail settings (which is why it imports by relative path: the scripts run lib/env.ts under Node).
import { ENQUIRY_TYPES, type EnquiryType } from "../content/constants.ts";

export { ENQUIRY_TYPES, type EnquiryType };

/** Who is asking, the form's second select (tpl.enquiryForm's roles, in its order); its words are messages. */
export const ENQUIRY_ROLES = ["homeowner", "designer", "engineer", "hotel", "other"] as const;
export type EnquiryRole = (typeof ENQUIRY_ROLES)[number];

/** The showroom select's last option, «Όποιο εξυπηρετεί» / "Either". */
export const ANY_SHOWROOM = "any";

/**
 * The names the form gives what travels beside the visitor's fields: each attached item (one per item, its JSON), the
 * page's address, the page's language, the token that dates the form (lib/mail/form-token.ts), the field people never
 * see and bots fill in (the honeypot), and the category the request is about, by its id, when Contact was opened from an
 * empty category's entry on Home (D-07: /contact?type=info&category=<id>).
 */
export const CARRIED = { item: "item", page: "page", lang: "lang", token: "token", trap: "website", category: "category" } as const;

/** What an attached item is: the page's own record, a choice made on the page (a configurator's), a saved-list item. */
export const ITEM_KINDS = ["page", "choice", "saved"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/**
 * An attached item as the form sends it, one JSON object per item: what it is, and, for a choice or a saved item, its
 * address on this site (isItemPath). The page's own record has no address: it is the record of the page the request came
 * from. No words travel: the server writes each item's words from content (finding 2 of the security review).
 */
export interface CarriedItem {
  readonly kind: ItemKind;
  readonly href?: string;
}

/** The fields a visitor fills in, in the order the form shows them and its error summary lists them. */
export const ENQUIRY_FIELDS = ["type", "showroom", "role", "name", "email", "phone", "area", "message", "consent"] as const;
export type EnquiryField = (typeof ENQUIRY_FIELDS)[number];

/** The text fields, each a line but the message. */
export const TEXT_FIELDS = ["name", "email", "phone", "area", "message"] as const;
export type TextField = (typeof TEXT_FIELDS)[number];

/** The longest each text field may be, in UTF-16 code units, as an input's maxlength counts them. */
export const FIELD_LIMITS: Readonly<Record<TextField, number>> = {
  name: 120,
  // RFC 5321's longest path, less its angle brackets.
  email: 254,
  phone: 40,
  area: 120,
  message: 5000,
};

/** What travels with the request beside the visitor's words: the attached items and the page's address. */
export const ATTACHMENT_LIMITS = {
  /** Items attached to one request: the page's record, the configurator's choices and the saved list together. */
  items: 50,
  /** One attached item's words: «Itaca · Lavabo 60 · Bianco · 3150». */
  label: 300,
  /** An address on the site, an item's or the page's. */
  path: 300,
} as const;

/**
 * Why a value is refused: empty where it is required; not an email address of the form name@example.com; longer than
 * its field takes; holding a character that cannot be sent (a control character, a line break in a one-line field, or a
 * direction override); a choice the form does not offer; the consent box left unticked.
 */
export type Problem = "required" | "email" | "long" | "characters" | "choice" | "consent";

/** A field and why it is refused. */
export interface FieldProblem {
  readonly field: EnquiryField;
  readonly problem: Problem;
}

const ATEXT = "[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]";
const LABEL = "[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?";
/**
 * An email address as a reply can be sent to it: a dot-atom local part (RFC 5322) of at most 64 characters, an at sign,
 * and a domain of at least two labels (the HTML standard's labels). ASCII only, with no space, quote, comma, angle
 * bracket or line break, so that the address can stand in the Reply-To header as it is. An address with non-Latin letters
 * is refused; the form's message names the form it takes.
 */
const EMAIL_ADDRESS = new RegExp(`^(?=[^@]{1,64}@)${ATEXT}+(?:\\.${ATEXT}+)*@${LABEL}(?:\\.${LABEL})+$`, "u");

/**
 * Characters that cannot be sent in any field: control characters other than the tab and the line breaks the message
 * keeps, and the directional overrides and isolates (U+202A to U+202E, U+2066 to U+2069), which can make the text the
 * owner reads in his mail differ from the text that was sent.
 */
const NEVER = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/u;
/** Line breaks, which a one-line field never holds: CR, LF, the line and paragraph separators, and NEL. */
const LINE_BREAK = /[\r\n\u2028\u2029\u0085]/u;
/** The tab, which a one-line field never holds either. */
const TAB = /\t/u;
/**
 * Invisible format characters (Unicode's Cf: zero-width space, LRM and RLM, the Arabic letter mark, the BOM, the soft
 * hyphen, tag characters, interlinear annotation), which a one-line field never needs (finding 11 of the security
 * review). The zero-width non-joiner and joiner (U+200C, U+200D) are kept: some scripts' words need them.
 */
const INVISIBLE = /(?![\u200C\u200D])\p{Cf}/u;
/** Every format character, to judge whether a field holds anything visible at all. */
const FORMAT = /\p{Cf}/gu;

export function isEmailAddress(value: string): boolean {
  return value.length <= FIELD_LIMITS.email && EMAIL_ADDRESS.test(value);
}

/** Whether text holds a character that cannot be sent; a one-line field also refuses line breaks, tabs and invisible characters. */
export function hasUnsendableCharacter(value: string, multiline: boolean): boolean {
  return NEVER.test(value) || (!multiline && (LINE_BREAK.test(value) || TAB.test(value) || INVISIBLE.test(value)));
}

/** Whether a field must be filled in: the name and the email address. */
export function isRequired(field: TextField): boolean {
  return field === "name" || field === "email";
}

/** A text field's problem with what it holds, or null when it is fine. Spaces and invisible characters alone are no value. */
export function textProblem(field: TextField, value: string): Problem | null {
  if (value.replace(FORMAT, "").trim() === "") {
    if (isRequired(field)) return "required";
    return value.trim() === "" ? null : "characters";
  }
  if (value.length > FIELD_LIMITS[field]) return "long";
  if (hasUnsendableCharacter(value, field === "message")) return "characters";
  if (field === "email" && !isEmailAddress(value)) return "email";
  return null;
}

/**
 * A page's path in the site's own address grammar (finding 7 of the security review): one leading slash, then segments of
 * lower-case Latin letters, digits and hyphens, as content's slugs are (lib/content/schemas/shared.ts), with /en/ before
 * an English page's; at most ATTACHMENT_LIMITS.path long. No query, no fragment, no percent sign, no dot, no other script:
 * nothing a mail program could read as another host or link.
 */
export function isSitePath(value: string): boolean {
  return value.length <= ATTACHMENT_LIMITS.path && /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/u.test(value);
}

/**
 * An attached item's address: a record's page (a brand, collection, product or showroom, in either language), and, for a
 * configurator's selection, its query of short keys and plain values («?t=cabinet&c=floor&w=90»). The server reads the
 * record and the selection from content and writes their own words and address; an address that names none is refused.
 */
export function isItemPath(value: string): boolean {
  return (
    value.length <= ATTACHMENT_LIMITS.path &&
    /^\/(?:en\/)?(?:brands|collections|products|showrooms)\/[a-z0-9-]+(?:\?[a-z]{1,3}=[A-Za-z0-9._-]{1,60}(?:&[a-z]{1,3}=[A-Za-z0-9._-]{1,60}){0,9})?$/u.test(value)
  );
}

/**
 * How long a form must have been open before it is sent: a person takes longer to fill it in, a script posting the form
 * as soon as it has it does not. The form waits out what is left of it before it sends, so a quick visitor never meets it.
 */
export const MIN_FILL_MS = 3000;
