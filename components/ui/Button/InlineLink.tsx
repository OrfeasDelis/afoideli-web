// The system's inline link (Button README and preview; bundle.css .ad-link): a link inside running text, always
// underlined. A link through next/link to a final address. A client component may add what a click does besides
// following it (step 1.9: the error summary's links move focus to their field).
import Link from "next/link";
import type { MouseEvent, ReactElement } from "react";

export interface InlineLinkProps {
  /** The final address a view gives, or a fragment on the same page. */
  readonly href: string;
  /** The linked words, in the page's language. */
  readonly children: string;
  /** A click's behaviour; calling preventDefault keeps the page where it is. */
  readonly onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export function InlineLink({ href, children, onClick }: InlineLinkProps): ReactElement {
  return (
    <Link className="ad-link" href={href} onClick={onClick}>
      {children}
    </Link>
  );
}
