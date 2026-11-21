// The email an enquiry becomes: plain text, in Greek, since the owner reads it, whatever language the visitor wrote in.
// The request type, what it is about and the page's address, the choices and the saved list's items, the showroom and
// who is asking, the visitor's name, email, phone, area and message exactly as they were typed, the page's language, the
// consent sentence the visitor ticked, and when it arrived. The form's own words (the field labels, the request types,
// the roles) are read from the Greek messages, so the email names each field as the Greek form does; the rest of its
// words are the email's own. The subject holds only the site's words: no visitor value reaches a header but the
// Reply-To address (lib/mail/message.ts).
import el from "@/messages/el.json";
import type { Locale } from "../content/constants.ts";
import type { AttachedItem, EnquiryRequest } from "./request.ts";

/** The request as the email writes it: each attached item with the words and the address content gives it. */
export type MailRequest = Omit<EnquiryRequest, "items"> & { readonly items: readonly AttachedItem[] };
import { ANY_SHOWROOM, type EnquiryRole, type EnquiryType } from "./rules.ts";

const FORM = el.tpl.enquiryForm;

const TYPE_WORDS: Readonly<Record<EnquiryType, string>> = {
  info: FORM.typeInfo,
  samples: FORM.typeSamples,
  project: FORM.typeProject,
  showroom: FORM.typeShowroom,
};

const ROLE_WORDS: Readonly<Record<EnquiryRole, string>> = {
  homeowner: FORM.roleHomeowner,
  designer: FORM.roleDesigner,
  engineer: FORM.roleEngineer,
  hotel: FORM.roleHotel,
  other: FORM.roleOther,
};

/** The email's own words. */
export const MAIL_WORDS = {
  /** Before the company's name, the name the email comes from: «Ιστότοπος Αφοί Δελή Ε.Ε.». */
  sender: "Ιστότοπος",
  subject: "Αίτημα από τον ιστότοπο",
  heading: "Νέο αίτημα από τον ιστότοπο",
  request: "Αίτημα",
  category: "Κατηγορία",
  page: "Σελίδα",
  choices: "Επιλογές",
  saved: "Από τη λίστα επιλογών",
  language: "Γλώσσα της σελίδας",
  languages: { el: "Ελληνικά", en: "Αγγλικά" } satisfies Readonly<Record<Locale, string>>,
  consent: "Συγκατάθεση: επέλεξε το πλαίσιο",
  received: "Ελήφθη",
  athens: "ώρα Ελλάδας",
  none: "—",
  reply: "Η απάντηση σε αυτό το μήνυμα πηγαίνει στο",
} as const;

export interface MailContext {
  /** The site's origin, for absolute addresses; null keeps the paths as they are. */
  readonly siteUrl: string | null;
  /** The showroom's name by its id, in Greek. */
  readonly showroomName: (id: string) => string | null;
  /** The category's label by its id, in Greek, as the taxonomy writes it; never the id itself. */
  readonly categoryName: (id: string) => string | null;
  /** The consent sentence as the visitor read it, in the page's language. */
  readonly consent: string;
  readonly receivedAt: Date;
}

/** The subject: the site's words and the request type, nothing the visitor typed. */
export function enquirySubject(request: Pick<EnquiryRequest, "type">): string {
  return `${MAIL_WORDS.subject}: ${TYPE_WORDS[request.type]}`;
}

/** The word for the request type, as the Greek form names it. */
export function typeWord(type: EnquiryType): string {
  return TYPE_WORDS[type];
}

function address(path: string, siteUrl: string | null): string {
  return siteUrl === null ? path : `${siteUrl}${path}`;
}

const line = (label: string, value: string): string => `${label}: ${value === "" ? MAIL_WORDS.none : value}`;

function listed(title: string, items: readonly AttachedItem[], siteUrl: string | null): readonly string[] {
  if (items.length === 0) return [];
  return [`${title}:`, ...items.map((item) => `- ${item.label}${item.href === null ? "" : ` (${address(item.href, siteUrl)})`}`)];
}

function receivedAt(date: Date): string {
  const when = new Intl.DateTimeFormat("el-GR", { dateStyle: "long", timeStyle: "short", hourCycle: "h23", timeZone: "Europe/Athens" }).format(date);
  return `${when} (${MAIL_WORDS.athens})`;
}

/** The email's text: every line ends in a newline; the message keeps its own line breaks. */
export function enquiryText(request: MailRequest, context: MailContext): string {
  const about = request.items.filter((item) => item.kind === "page");
  const showroom = request.showroom === ANY_SHOWROOM ? FORM.showroomAny : (context.showroomName(request.showroom) ?? request.showroom);
  const category = request.category === null ? null : context.categoryName(request.category);
  const lines = [
    MAIL_WORDS.heading,
    "",
    line(MAIL_WORDS.request, TYPE_WORDS[request.type]),
    ...(category === null ? [] : [line(MAIL_WORDS.category, category)]),
    ...about.map((item) => line(FORM.about, item.label)),
    ...(request.page === null ? [] : [line(MAIL_WORDS.page, address(request.page, context.siteUrl))]),
    ...listed(MAIL_WORDS.choices, request.items.filter((item) => item.kind === "choice"), context.siteUrl),
    ...listed(MAIL_WORDS.saved, request.items.filter((item) => item.kind === "saved"), context.siteUrl),
    line(FORM.showroom, showroom),
    line(FORM.role, ROLE_WORDS[request.role]),
    "",
    line(FORM.name, request.name),
    line(FORM.email, request.email),
    line(FORM.phone, request.phone),
    line(FORM.area, request.area),
    "",
    `${FORM.message}:`,
    request.message.trim() === "" ? MAIL_WORDS.none : request.message,
    "",
    line(MAIL_WORDS.language, MAIL_WORDS.languages[request.lang]),
    `${MAIL_WORDS.consent} «${context.consent}»`,
    line(MAIL_WORDS.received, receivedAt(context.receivedAt)),
    "",
    `${MAIL_WORDS.reply} ${request.email}.`,
  ];
  return `${lines.join("\n")}\n`;
}
