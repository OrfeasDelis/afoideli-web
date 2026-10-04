// The range explorer's surfaces (tpl.explorer; bundle.css .ad-optiongroup, .ad-segmented): an option group whose legend
// gives the chosen surface's one-line description, around the system's segmented control, a radiogroup of the surfaces'
// names named «Επιφάνεια», with a roving tabindex (step 1.8's hook, which the explorer holds). bundle.css fills the
// chosen surface in ink from its aria-checked.
import type { ReactElement } from "react";
import type { RovingRadioGroup } from "@/components/ds/behaviour";
import type { ExplorerSurface } from "./selection";

export interface SurfaceControlProps {
  /** «Επιφάνεια»: the legend and the radiogroup's name. */
  readonly legend: string;
  /** The chosen surface's description, which the legend's output shows. */
  readonly description: string;
  readonly surfaces: readonly ExplorerSurface[];
  readonly group: RovingRadioGroup;
}

export function SurfaceControl({ legend, description, surfaces, group }: SurfaceControlProps): ReactElement {
  return (
    <fieldset className="ad-optiongroup">
      <legend>
        {`${legend} `}
        <output>{description}</output>
      </legend>
      <div className="ad-segmented" aria-label={legend} {...group.groupProps}>
        {surfaces.map((surface) => (
          <button key={surface.id} type="button" {...group.radioProps(surface.id)}>
            {surface.name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
