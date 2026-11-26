"use client";
import { ErrorView } from "@/components/pages/ErrorView";

// A page of the site that fails shows the error page inside the site's frame, in the page's language.
export default function SiteError({ retry }: { readonly error: unknown; readonly retry: () => void; readonly reset: () => void }) {
  return <ErrorView retry={retry} />;
}
