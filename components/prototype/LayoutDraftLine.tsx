// The review line between a product's current page and the draft of an alternative layout (round 13, task C): one quiet
// line at the top of each, linking to the other, so the owner can open the two side by side and choose. It is a note
// about the page, not product content: its own band, the smallest reading size, in secondary text. Both pages take it
// from here, so it goes in one place once the owner has chosen.
import Link from "next/link";
import type { ReactElement } from "react";
import { draftProductPath } from "@/lib/content/routes";

export interface LayoutDraftLineProps {
  /** The product's slug: the draft's address is built from it. */
  readonly slug: string;
  /** The product's current page, as its view gives it. */
  readonly href: string;
  /** The page the line stands on. */
  readonly on: "draft" | "current";
}

export function LayoutDraftLine({ slug, href, on }: LayoutDraftLineProps): ReactElement {
  return (
    <div className="fb-product-review" role="note" data-block="review">
      <p className="shell">
        {on === "draft" ? (
          <>
            {"Πρόχειρο εναλλακτικής διάταξης · "}
            <Link href={href}>Δείτε την τρέχουσα σελίδα</Link>
          </>
        ) : (
          <Link href={draftProductPath(slug, "el")}>Δείτε την εναλλακτική διάταξη (πρόχειρο)</Link>
        )}
      </p>
    </div>
  );
}
