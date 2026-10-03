// The system's back link, tpl.backlink in bundle.js (bundle.css .ad-contextbar, .ad-backlink): one link to the page
// above, named by that page and led by the left arrow, at least 44px tall. On a detail page it is the only way back:
// the site has no breadcrumbs (CLAUDE.md, Layout). The template may set a caption beside it, as the proof pages set the
// sub-category. A link through next/link to a final address.
import Link from "next/link";
import type { ReactElement } from "react";
import { Icon } from "@/components/ds/Icon";

export interface BackLinkProps {
  /** The final address of the page above. */
  readonly href: string;
  /** That page's name, in the page's language. */
  readonly children: string;
  /** A caption beside the link (the template's extra); an empty one is left out, as the template leaves it out. */
  readonly caption?: string;
}

export function BackLink({ href, children, caption }: BackLinkProps): ReactElement {
  return (
    <div className="ad-contextbar">
      <Link className="ad-backlink" href={href}>
        <Icon name="arrow-left" className="ad-icon--sm" />
        <span>{children}</span>
      </Link>
      {caption ? <span className="ad-caption">{caption}</span> : null}
    </div>
  );
}
