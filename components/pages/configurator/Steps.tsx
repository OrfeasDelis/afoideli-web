"use client";
// The steps of a configurator, each as the component library's swatch group (components/ui/Swatch): swatches where the
// supplier gives a material image, the segmented control where it gives names only, or OptionList's rows for long
// names. A group is a radio group with a roving tab stop, so the whole configurator is reached and changed from the
// keyboard (Tab to a step, arrows to choose, skipping options the choices so far rule out). The choice is held by the
// parent, which keeps it in the address.
import type { ReactElement } from "react";
import { SwatchGroup } from "@/components/ui/Swatch";
import { OptionList } from "./OptionList";
import type { StepView } from "./types";

export interface StepsProps {
  readonly steps: readonly StepView[];
  /** A choice: the step's id and the option's value. */
  readonly onChoose: (stepId: string, value: string) => void;
}

export function Steps({ steps, onChoose }: StepsProps): ReactElement {
  return (
    <div className="site-config__steps config-panel">
      {steps.map((step) => (
        <div key={step.id} className="config-group">
          {step.display === "list" ? (
            <OptionList legend={step.legend} options={step.options} value={step.value} onValueChange={(value) => onChoose(step.id, value)} />
          ) : (
            <SwatchGroup legend={step.legend} options={step.options} value={step.value} size={step.size} onValueChange={(value) => onChoose(step.id, value)} />
          )}
        </div>
      ))}
    </div>
  );
}
