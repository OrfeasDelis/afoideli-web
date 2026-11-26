// The enquiry as the server reads it from the form's data, with the rules the form shows (lib/mail/rules.ts) and nothing
// repaired: a value is taken as it came, or the request is refused. Two kinds of refusal:
//   - a field a person filled in breaks a rule (empty, too long, a character that cannot be sent, not an address, a
//     choice the form does not offer, the box left unticked): the form says which and how to fix it;
//   - the data is not what the form sends (a key it never writes, a key twice, a file, an item that is not one, more
//     items than the form attaches, an address outside the site's own grammar, a language the site does not have): it is
//     refused whole, and the answer says nothing more.
// An attached item carries no words, only what it is and its address (lib/mail/rules.ts, CarriedItem); the action looks
// each one up in content and writes the record's own words (lib/mail/enquiry.ts), so no visitor's words pass for the
// site's own in the email.
// The token and the honeypot are read here and judged by the action (lib/mail/enquiry.ts).
import { z } from "zod";
import { isLocale, type Locale } from "../content/constants.ts";
import type { SubmittedValues } from "./result.ts";
import {
  ANY_SHOWROOM,
  ATTACHMENT_LIMITS,
  CARRIED,
  ENQUIRY_FIELDS,
  ENQUIRY_ROLES,
  ENQUIRY_TYPES,
  TEXT_FIELDS,
  isItemPath,
  isSitePath,
  textProblem,
  type EnquiryField,
  type EnquiryRole,
  type EnquiryType,
  type FieldProblem,
  type ItemKind,
} from "./rules.ts";

/** An attached item as the request names it: what it is, and the address of a choice or a saved item. */
export interface ItemRef {
  readonly kind: ItemKind;
  /** A choice's or a saved item's address (isItemPath); null for the page's own record. */
  readonly href: string | null;
}

/** An attached item as the email writes it: the words and the address the site's content gives the record. */
export interface AttachedItem {
  readonly kind: ItemKind;
  readonly label: string;
  /** The item's page on this site, a path the site builds: its Greek one, whichever language it was attached in. */
  readonly href: string | null;
}

export interface EnquiryRequest {
  readonly type: EnquiryType;
  /** A showroom's id, or ANY_SHOWROOM. */
  readonly showroom: string;
  readonly role: EnquiryRole;
  readonly name: string;
  readonly email: string;
  /** "" when not given, as the optional fields. */
  readonly phone: string;
  readonly area: string;
  readonly message: string;
  readonly items: readonly ItemRef[];
  /** The path of the page the visitor wrote from, when the form sent it. */
  readonly page: string | null;
  /** The category the request is about (Home's empty categories open one), by its id; one the site names, else refused. */
  readonly category: string | null;
  readonly lang: Locale;
}

export type ReadEnquiry =
  | { readonly kind: "ok"; readonly request: EnquiryRequest; readonly token: string; readonly trap: string }
  | { readonly kind: "invalid"; readonly problems: readonly FieldProblem[]; readonly values: SubmittedValues; readonly token: string; readonly trap: string }
  | { readonly kind: "malformed" };

/** The longest a carried value may be: an item's JSON, the token, the honeypot. */
const CARRIED_LIMITS = { item: 1000, token: 200, trap: 1000 } as const;

const ItemSchema = z.union([
  z.strictObject({ kind: z.literal("page") }),
  z.strictObject({ kind: z.enum(["choice", "saved"]), href: z.string().refine(isItemPath) }),
]);

const SINGLE_KEYS: ReadonlySet<string> = new Set([...ENQUIRY_FIELDS, CARRIED.page, CARRIED.lang, CARRIED.token, CARRIED.trap, CARRIED.category]);

/** Next.js's own keys of a form posted to a Server Action before the page's scripts run ($ACTION_ID_…, $ACTION_KEY). */
const isFrameworkKey = (key: string): boolean => key.startsWith("$ACTION");

class Malformed extends Error {}

/** The one text value of a key, "" when absent; a key given twice, or a file, is not what the form sends. */
function single(data: FormData, key: string, limit = Number.POSITIVE_INFINITY): string {
  const values = data.getAll(key);
  if (values.length > 1) throw new Malformed();
  const [value = ""] = values;
  if (typeof value !== "string" || value.length > limit) throw new Malformed();
  return value;
}

function items(data: FormData): readonly ItemRef[] {
  const raw = data.getAll(CARRIED.item);
  if (raw.length > ATTACHMENT_LIMITS.items) throw new Malformed();
  const read = raw.map((entry): ItemRef => {
    if (typeof entry !== "string" || entry.length > CARRIED_LIMITS.item) throw new Malformed();
    let parsed: unknown;
    try {
      parsed = JSON.parse(entry);
    } catch {
      throw new Malformed();
    }
    const result = ItemSchema.safeParse(parsed);
    if (!result.success) throw new Malformed();
    return { kind: result.data.kind, href: "href" in result.data ? result.data.href : null };
  });
  // One page has one record: the form attaches it once.
  if (read.filter((item) => item.kind === "page").length > 1) throw new Malformed();
  return read;
}

function choice<T extends string>(field: EnquiryField, value: string, allowed: readonly T[], problems: FieldProblem[]): T | null {
  if (value === "") {
    problems.push({ field, problem: "required" });
    return null;
  }
  const found = allowed.find((option) => option === value);
  if (found === undefined) problems.push({ field, problem: "choice" });
  return found ?? null;
}

/**
 * The enquiry the data holds. `showrooms` are the ids the form offers; ANY_SHOWROOM is always offered. `categories` are
 * the ids a request may name as what it is about; any other is a request the form does not make. The consent box sends
 * "on", as a checkbox with no value does.
 */
export function readEnquiry(data: FormData, showrooms: ReadonlySet<string>, categories: ReadonlySet<string> = new Set()): ReadEnquiry {
  try {
    for (const key of new Set(data.keys())) {
      if (!SINGLE_KEYS.has(key) && key !== CARRIED.item && !isFrameworkKey(key)) throw new Malformed();
    }
    const lang = single(data, CARRIED.lang);
    if (!isLocale(lang)) throw new Malformed();
    const page = single(data, CARRIED.page);
    if (page !== "" && !isSitePath(page)) throw new Malformed();
    const category = single(data, CARRIED.category);
    if (category !== "" && !categories.has(category)) throw new Malformed();
    const consentValue = single(data, "consent");
    if (consentValue !== "" && consentValue !== "on") throw new Malformed();
    const token = single(data, CARRIED.token, CARRIED_LIMITS.token);
    const trap = single(data, CARRIED.trap, CARRIED_LIMITS.trap);
    const attached = items(data);
    const text = Object.fromEntries(TEXT_FIELDS.map((field) => [field, single(data, field)])) as Record<(typeof TEXT_FIELDS)[number], string>;
    const values: SubmittedValues = { type: single(data, "type"), showroom: single(data, "showroom"), role: single(data, "role"), ...text, consent: consentValue === "on" };

    const problems: FieldProblem[] = [];
    const type = choice("type", values.type, ENQUIRY_TYPES, problems);
    const showroom = choice("showroom", values.showroom, [ANY_SHOWROOM, ...showrooms], problems);
    const role = choice("role", values.role, ENQUIRY_ROLES, problems);
    for (const field of TEXT_FIELDS) {
      const problem = textProblem(field, text[field]);
      if (problem !== null) problems.push({ field, problem });
    }
    if (!values.consent) problems.push({ field: "consent", problem: "consent" });
    if (problems.length > 0 || type === null || showroom === null || role === null) {
      const order = (problem: FieldProblem): number => ENQUIRY_FIELDS.indexOf(problem.field);
      return { kind: "invalid", problems: [...problems].sort((a, b) => order(a) - order(b)), values, token, trap };
    }
    return {
      kind: "ok",
      request: { type, showroom, role, ...text, items: attached, page: page === "" ? null : page, category: category === "" ? null : category, lang },
      token,
      trap,
    };
  } catch (error) {
    if (error instanceof Malformed) return { kind: "malformed" };
    throw error;
  }
}
