// A showroom's address as the original templates write it in the showroom card and the footer (tpl.showroomCard and
// tpl.footer): its lines in order, separated by <br>.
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
