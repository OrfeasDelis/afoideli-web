"use client";
import { FramelessErrorView } from "@/components/site/FramelessError";

// When the site's frame itself fails (app/[locale]/(site)/layout.tsx: the site record cannot be read, or the content fails
// its check), the error page stands without it, in the page's language, inside the locale layout's .ad-page (round 17,
// R-22): in the page's margin, with the logo leading home and the showrooms' phones and the email from the records, which
// the locale layout reads for it (round 17, wave 8, BR-14).
export default function LocaleError({ retry }: { readonly error: unknown; readonly retry: () => void; readonly reset: () => void }) {
  return <FramelessErrorView retry={retry} />;
}
