"use client";
// What the site gives every enquiry form on its pages, once, from the frame around them (components/prototype/Shell.tsx):
// the ways to reach the business when a request cannot be sent (each showroom's phones and the company's email address,
// from content), and the consent line when content holds one. A form outside the site's frame (the design system's
// previews) has none, and keeps what its props give it.
import { createContext, useContext, type ReactElement, type ReactNode } from "react";
import type { LinkView } from "@/components/ui/types";
import type { ConsentPart } from "./types";

/** One showroom's phones, as tel: links, under its name. */
export interface ShowroomPhones {
  readonly showroom: string;
  readonly phones: readonly LinkView[];
}

export interface EnquiryContacts {
  readonly showrooms: readonly ShowroomPhones[];
  /** The company's email address as a mailto: link. */
  readonly email: LinkView | null;
}

export interface EnquirySite {
  readonly contacts: EnquiryContacts | null;
  /** The consent line from content, with the privacy page's link once that page exists; null leaves the form's own. */
  readonly consent: readonly [ConsentPart, ...ConsentPart[]] | null;
}

const NONE: EnquirySite = Object.freeze({ contacts: null, consent: null });

const EnquirySiteContext = createContext<EnquirySite>(NONE);

export function EnquirySiteProvider({ value, children }: { readonly value: EnquirySite; readonly children: ReactNode }): ReactElement {
  return <EnquirySiteContext.Provider value={value}>{children}</EnquirySiteContext.Provider>;
}

export function useEnquirySite(): EnquirySite {
  return useContext(EnquirySiteContext);
}
