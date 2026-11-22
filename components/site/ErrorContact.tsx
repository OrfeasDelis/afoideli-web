"use client";
// What the site-wide error page offers a visitor (round 17, wave 8, BR-14): the showrooms' phones and the company's email,
// which the locale layout reads for every page (lib/content, getErrorContact) and gives here, above the error boundary of the
// site's frame, so that the page shown when the frame itself fails (app/[locale]/error.tsx) can still offer them. Null when
// no record can give them.
import { createContext, useContext, type ReactElement, type ReactNode } from "react";
import type { ErrorContact } from "@/lib/content";

const ErrorContactContext = createContext<ErrorContact | null>(null);

export function ErrorContactProvider({ contact, children }: { readonly contact: ErrorContact | null; readonly children: ReactNode }): ReactElement {
  return <ErrorContactContext.Provider value={contact}>{children}</ErrorContactContext.Provider>;
}

export function useErrorContact(): ErrorContact | null {
  return useContext(ErrorContactContext);
}
