"use client";
// An option group as a list of hairline-ruled rows, for options with long names (a type of mixer): the same radio group as
// the swatch group and the segmented control (a fieldset whose legend repeats the choice, role="radiogroup" around
// role="radio" rows, a roving tab stop, arrows to choose, unavailable rows skipped), drawn as a menu instead of a wall of
// boxes. The chosen row carries a check and the sunken ground, so the cue is a shape and not colour alone; an unavailable
// row keeps its name and says why in its note. A piece of the site's own (site-optionlist), built on the component
// library's hook, tokens and icon, since the library's option group has no list form.
import { useId, type ReactElement } from "react";
import { useRovingRadioGroup } from "@/components/ui/behaviour";
import { Icon } from "@/components/ui/Icon";
import type { SwatchOption } from "@/components/ui/Swatch";
import { OptionGroup } from "@/components/ui/Swatch/OptionGroup";

export interface OptionListProps {
  readonly legend: string;
  readonly options: readonly SwatchOption[];
  /** The chosen option's value, or null for none. */
  readonly value: string | null;
  readonly onValueChange: (value: string) => void;
}

export function OptionList({ legend, options, value, onValueChange }: OptionListProps): ReactElement | null {
  const legendId = useId();
  const group = useRovingRadioGroup({
    options: options.map((option) => ({ value: option.value, disabled: option.status === "unavailable" })),
    value,
    onValueChange,
  });
  if (options.length === 0) return null;
  const choice = options.find((option) => option.value === group.value)?.name ?? "";
  return (
    <OptionGroup legendId={legendId} legend={legend} choice={choice}>
      <div className="site-optionlist" {...group.groupProps} aria-labelledby={legendId}>
        {options.map((option) => (
          <button key={option.value} type="button" className="site-optionlist__row" {...group.radioProps(option.value)}>
            <span>{option.name}</span>
            {option.note === undefined ? null : <span className="ad-caption">{option.note}</span>}
            <Icon name="check" className="site-optionlist__check" />
          </button>
        ))}
      </div>
    </OptionGroup>
  );
}
