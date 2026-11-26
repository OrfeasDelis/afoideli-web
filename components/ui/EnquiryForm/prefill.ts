"use client";
// The enquiry prefill (step 1.9; SITE_PLAN.md 3.9, Enquiry actions): how an enquiry action reaches the page's form. An
// action is a link to #enquiry that, once scripting runs, also sets the request type and what is attached, then moves
// focus to the form's title, as bundle.js's [data-ad-enquire] click does to the form. The page has one form, the one
// provider of #enquiry; the action calls prefillEnquiry, a page singleton like showToast, and the form that is on the
// page applies the request. A request sent while no form is on the page is not kept for a later one, so nothing carries
// over to the next page. Step 8 drives it: the actions' clicks, and the Contact page attaching the saved list.
import { useEffect, useEffectEvent } from "react";
import type { EnquiryPrefill } from "./types";

type PrefillListener = (request: EnquiryPrefill) => void;

/** The forms on the page that listen. Only the browser changes this, from effects. */
let listeners: ReadonlySet<PrefillListener> = new Set();

/** Sets the request type, attaches items and chooses the showroom in the page's form, as an enquiry action does. */
export function prefillEnquiry(request: EnquiryPrefill): void {
  for (const listener of listeners) listener(request);
}

/** The form's side: applies each request sent while it is on the page. */
export function useEnquiryPrefill(onPrefill: PrefillListener): void {
  const apply = useEffectEvent(onPrefill);
  useEffect(() => {
    const listener: PrefillListener = (request) => apply(request);
    listeners = new Set([...listeners, listener]);
    return () => {
      listeners = new Set([...listeners].filter((entry) => entry !== listener));
    };
  }, []);
}
