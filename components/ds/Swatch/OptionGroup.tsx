// The system's option group, as tpl.swatchGroup writes it (bundle.css .ad-optiongroup): a fieldset whose legend names
// the group and repeats the chosen option's name in an <output> (Swatch README: «the legend repeats the selected name»),
// which also announces a new choice politely, as an output's status role does. The legend's id names the radiogroup.
import type { ReactElement, ReactNode } from "react";

export interface OptionGroupProps {
  /** The legend's id, which the group's radiogroup names itself by (aria-labelledby). */
  readonly legendId: string;
  /** The group's name, in the page's language («Χρώμα», «Επένδυση»). */
  readonly legend: string;
  /** The chosen option's name, or "" when nothing is chosen. */
  readonly choice: string;
  /** The radiogroup. */
  readonly children: ReactNode;
}

export function OptionGroup({ legendId, legend, choice, children }: OptionGroupProps): ReactElement {
  return (
    <fieldset className="ad-optiongroup">
      <legend id={legendId}>
        {`${legend} `}
        <output>{choice}</output>
      </legend>
      {children}
    </fieldset>
  );
}
