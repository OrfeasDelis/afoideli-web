"use client";
import { ErrorView } from "@/components/prototype/ErrorView";

// A page of the site that fails shows the error page inside the site's frame, in the page's language (round 17, R-22).
export default function SiteError({ retry }: { readonly error: unknown; readonly retry: () => void; readonly reset: () => void }) {
  return <ErrorView retry={retry} />;
}
