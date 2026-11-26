// The design's one device for "opens in place": a + that rotates to × while its control is expanded (the stylesheet's
// .xplus rotates it when the control's aria-expanded is true, or a details is open). Decorative: the control's words
// name it.
import type { ReactElement } from "react";

export function Plus(): ReactElement {
  return (
    <i className="xplus" aria-hidden="true">
      +
    </i>
  );
}
