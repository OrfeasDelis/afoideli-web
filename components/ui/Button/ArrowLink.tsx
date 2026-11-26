// Arrow link: navigation that is not the view's action, its underlined label followed by the arrow, at least 44px tall,
// as the original Button README and preview draw it (design-system/vendor/components/Button). A link through next/link
// to a final address.
import Link from "next/link";
import type { ReactElement } from "react";
import { Icon } from "@/components/ui/Icon";

export interface ArrowLinkProps {
  /** The final address a view gives. */
  readonly href: string;
  /** The label, in the page's language. */
  readonly children: string;
}

export function ArrowLink({ href, children }: ArrowLinkProps): ReactElement {
  return (
    <Link className="ad-arrowlink" href={href}>
      <span>{children}</span>
      <Icon name="arrow-right" />
    </Link>
  );
}
