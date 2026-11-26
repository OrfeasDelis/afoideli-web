// Back link: one link to the page above, named by that page and led by the left arrow, at least 44px tall, after the
// original template (tpl.backlink in design-system/vendor/components/bundle.js). Only the component gallery draws it:
// the site's pages lead back through breadcrumbs (components/shell/Breadcrumb). A caption may stand beside it, as the
// original proof pages set the sub-category there. A link through next/link to a final address.
import Link from "next/link";
import type { ReactElement } from "react";
import { Icon } from "@/components/ui/Icon";

export interface BackLinkProps {
  /** The final address of the page above. */
  readonly href: string;
  /** That page's name, in the page's language. */
  readonly children: string;
  /** A caption beside the link (the template's extra); an empty one is left out, as the original leaves it out. */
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
