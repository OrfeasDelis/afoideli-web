"use client";
import { manrope } from "@/app/fonts";
import { GLOBAL_ERROR_COPY, GlobalErrorView } from "@/components/prototype/GlobalErrorView";

// When the root layout itself fails, Next.js shows this document in its place (round 17, R-22): Greek, with the English
// beside it (components/prototype/GlobalErrorView.tsx). It imports no stylesheet: one imported here could reach every
// page after the site's own and change their order, so the page is plain text and a button, in the site's font.
export default function GlobalError({ retry }: { readonly error: unknown; readonly retry: () => void; readonly reset: () => void }) {
  return (
    <html lang="el" className={manrope.variable}>
      <body>
        <div className="ad-page">
          <title>{GLOBAL_ERROR_COPY.el.title}</title>
          <GlobalErrorView retry={retry} />
        </div>
      </body>
    </html>
  );
}
