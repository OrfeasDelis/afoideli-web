"use client";
import { ErrorView } from "@/components/prototype/ErrorView";

// When the site's frame itself fails (app/[locale]/(site)/layout.tsx: the site record cannot be read, say), the error page
// stands without it, in the page's language, inside the locale layout's .ad-page (round 17, R-22).
export default function LocaleError({ retry }: { readonly error: unknown; readonly retry: () => void; readonly reset: () => void }) {
  return <ErrorView retry={retry} />;
}
