// The system's inline link (Button README and preview; bundle.css .ad-link): a link inside running text, always
// underlined. A link through next/link to a final address.
import Link from "next/link";
import type { ReactElement } from "react";

export interface InlineLinkProps {
  /** The final address a view gives, or a fragment on the same page. */
  readonly href: string;
  /** The linked words, in the page's language. */
  readonly children: string;
}

export function InlineLink({ href, children }: InlineLinkProps): ReactElement {
  return (
    <Link className="ad-link" href={href}>
      {children}
    </Link>
  );
}
