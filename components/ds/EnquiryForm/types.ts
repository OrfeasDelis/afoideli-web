// The enquiry form's view data (step 1.9; SITE_PLAN.md 2.2, 3.3 and 3.9): the request types, what the form is about,
// the showrooms to choose from, the consent line, and the prefill an enquiry action sends. Every string arrives in the
// page's language.
import type { LinkView } from "@/components/ds/types";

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
