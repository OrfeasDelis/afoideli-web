// The site's one mark for "leads elsewhere", by the owner's decision: every navigating link ends with it, and nothing
// else carries it. Its glyph is the stylesheet's custom property --fb-go-mark, so the mark is swapped in one place for
// the whole site; the buttons' and arrow links' own marks read the same property. Decorative: the link's words name it.
import type { ReactElement, ReactNode } from "react";

export function Go(): ReactElement {
  return <i className="fb-go" aria-hidden="true" />;
}

/** The trailing «↗» some messages write (a link's label in the menu, the footer, Home's opener), as the site's mark. */
const TRAILING = /\s*↗\s*$/u;

/** A label with its written arrow drawn as the mark; a label without one is returned as it is. */
export function withGo(label: string): ReactNode {
  if (!TRAILING.test(label)) return label;
  return (
    <>
      {label.replace(TRAILING, "")} <Go />
    </>
  );
}
