"use client";
// The page Next.js shows when the root layout itself fails (app/global-error.tsx; round 17, R-22), such as a server whose
// stage is not its build's (lib/stage-guard.ts). It renders outside the messages provider and cannot tell the address's
// language, so it is Greek with the English beside it. Its words are the error page's, messages/*.json site.error, written
// here because the messages files would load with every page (tests/app/global-error.test.tsx keeps the two equal). Its
// one button tries again; no link leads elsewhere, since every page shares the layout that failed.
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";

export const GLOBAL_ERROR_COPY = {
  el: {
    title: "Η σελίδα δεν φορτώθηκε",
    deck: "Παρουσιάστηκε σφάλμα κατά τη φόρτωση της σελίδας. Δοκιμάστε ξανά ή επιστρέψτε στην αρχική σελίδα.",
    retry: "Δοκιμάστε ξανά",
  },
  en: {
    title: "The page did not load",
    deck: "An error occurred while loading the page. Try again, or go back to the home page.",
    retry: "Try again",
  },
} as const;

export function GlobalErrorView({ retry }: { readonly retry: () => void }): ReactElement {
  const { el, en } = GLOBAL_ERROR_COPY;
  return (
    <main id="main" className="site-main">
      <div className="ad-wrap ad-stack">
        <h1 className="type-h1">{el.title}</h1>
        <p className="type-body-lg">{el.deck}</p>
        <div lang="en" className="ad-stack">
          <p className="type-h3">{en.title}</p>
          <p className="type-body-lg">{en.deck}</p>
        </div>
        <div className="ad-btnrow">
          <Button variant="primary" behaviour={{ onClick: () => retry() }}>
            {el.retry} <span lang="en">· {en.retry}</span>
          </Button>
        </div>
      </div>
    </main>
  );
}
