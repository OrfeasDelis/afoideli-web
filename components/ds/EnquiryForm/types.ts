// The enquiry form's view data (step 1.9; SITE_PLAN.md 2.2, 3.3 and 3.9): the request types, what the form is about,
// the showrooms to choose from, the consent line, and the prefill an enquiry action sends. Every string arrives in the
// page's language.
import type { LinkView } from "@/components/ds/types";
import type { Locale } from "@/lib/content/constants";
import type { EnquiryAction } from "@/lib/mail/result";
import type { ItemKind } from "@/lib/mail/rules";

/** The system's four request types (SITE_PLAN.md 2.2, EnquiryType), in the order the form offers them. */
export const ENQUIRY_TYPES = ["info", "samples", "project", "showroom"] as const;
export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

/** Each request type's title and description, as tpl.enquiryForm.<key> in messages. */
export const ENQUIRY_TYPE_MESSAGES: Readonly<Record<EnquiryType, { readonly title: string; readonly description: string }>> = {
  info: { title: "typeInfo", description: "typeInfoDesc" },
  samples: { title: "typeSamples", description: "typeSamplesDesc" },
  project: { title: "typeProject", description: "typeProjectDesc" },
  showroom: { title: "typeShowroom", description: "typeShowroomDesc" },
};

/** Whether a value read in the browser, such as an address's ?type=, is a request type; others are ignored (3.9). */
export function isEnquiryType(value: string): value is EnquiryType {
  return ENQUIRY_TYPES.some((type) => type === value);
}

/**
 * What the enquiry is about, shown as a removable chip in «Σχετικά με»: the page's record, the colour and surface
 * chosen in the range, or an item of the saved list.
 */
export interface EnquiryContextItem {
  /** The record's or the selection's id (a saved item's id): an item is attached once. */
  readonly id: string;
  /** The chip's words: the name as the manufacturer writes it, with the selection when there is one. */
  readonly label: string;
  /**
   * What the item is, as the site's form sends it (lib/mail/rules.ts): the page's own record (the page's items), a choice
   * made on the page (what an enquiry action attaches), or a saved-list item; or the category the request is about (D-07),
   * which the form sends as its id (CarriedFields). The system's form has no such notion.
   */
  readonly kind?: ItemKind | "category";
  /** The item's page on this site, which the email links. */
  readonly href?: string;
  /** A category item's id in the taxonomy. */
  readonly ref?: string;
}

/** A showroom the visitor may choose: its record's id and its name. */
export interface EnquiryShowroom {
  readonly id: string;
  readonly name: string;
}

/** A piece of the consent line: words, or the link to the privacy page. */
export type ConsentPart = string | LinkView;

/**
 * What an enquiry action sets in the page's form (SITE_PLAN.md 3.9): the request type it stands for, what it attaches
 * and the showroom it names. A type or showroom the form does not offer is ignored; an item already attached stays once.
 */
export interface EnquiryPrefill {
  readonly type?: EnquiryType;
  readonly context?: readonly EnquiryContextItem[];
  readonly showroom?: string;
  /**
   * Moves focus to the form's title, as an enquiry action does once it has led to the form. A prefill the page makes on
   * its own, such as the Contact page attaching the saved list (step 8), leaves focus where it is.
   */
  readonly focus?: boolean;
}

/**
 * The site's form, which sends (step 8, D-04): without it, the form is the system's demonstration, which never sends and
 * says so (the design system's previews keep it).
 */
export interface EnquiryLive {
  /** The Server Action that sends the request (components/prototype/enquiry-action.ts). */
  readonly action: EnquiryAction;
  /** The token that dates the form, written with the page (lib/mail/form-token.ts). */
  readonly token: string;
  /** Whether the site has mail settings: without them the form says, beside its button, that nothing is sent. */
  readonly sending: boolean;
  /** The page's language, sent with the request so that the email names it. */
  readonly lang: Locale;
  /** Attaches the saved list's items, each a removable chip (Contact, R-27). */
  readonly attachSaved?: boolean;
  /**
   * The category the request is about, when Contact was opened from Home's entry for a category that holds nothing yet
   * (D-07, /contact?type=info&category=<id>): its id and its label in the page's language, from the taxonomy. It shows as
   * a removable chip, and the form sends its id; the server writes the category's label in the email.
   */
  readonly category?: { readonly id: string; readonly label: string };
  /**
   * The compact band of a record's page (A-06): what the request is about and the four request types first, none
   * chosen; the fields show once a type is chosen, or the page's own type when one of its enquiry links is followed.
   */
  readonly compact?: boolean;
}
