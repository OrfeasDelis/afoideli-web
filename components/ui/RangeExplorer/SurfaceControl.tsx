// The range explorer's surfaces (the original tpl.explorer's .ad-optiongroup and .ad-segmented): an option group whose
// legend gives the chosen surface's one-line description, around the segmented control, a radiogroup of the surfaces'
// names named «Επιφάνεια», with a roving tabindex (useRovingRadioGroup, which the explorer holds). The stylesheet fills
// the chosen surface in ink from its aria-checked.
import type { ReactElement } from "react";
import type { RovingRadioGroup } from "@/components/ui/behaviour";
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
