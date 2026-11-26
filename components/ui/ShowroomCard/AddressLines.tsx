// A showroom's address as the system writes it, in the showroom card and in the footer: its lines in order,
// separated by <br> (bundle.js, tpl.showroomCard and tpl.footer).
import { Fragment, type ReactElement } from "react";

export interface AddressLinesProps {
  /** The address, one entry per line, in the page's language. */
  readonly lines: readonly string[];
}

export function AddressLines({ lines }: AddressLinesProps): ReactElement {
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </>
  );
}
