"use client";
// The system's swatch group, tpl.swatchGroup in bundle.js (Swatch README; 30-accessibility.md, keyboard table;
// bundle.css .ad-optiongroup, .ad-swatches): an option group whose legend repeats the choice, around a radiogroup of
// swatches with a roving tabindex (the 1.8 hook): Tab enters at the chosen option, arrow keys move and choose, skipping
// unavailable options and those not shown, Home and End reach the ends. Past the maximum, options wait in the hidden
// rest until «Εμφάνιση όλων (n)» shows them; with no maximum given, a group of more than eight shows eight (README). A
// group whose options have no material image lists them by name in the system's segmented control (NameOption).
//
// Two departures, recorded in DECISIONS.md 1.9. The rest carries display: contents from the first render, the value
// bundle.js sets when it shows it, so that `hidden` alone carries its state (bundle.css hides [hidden] inside .ad-page
// with !important). «Εμφάνιση όλων» sits inside the radiogroup, as the template puts it, and only keys from a radio
// move the choice there: bundle.js's keys act from any element of the group, so an arrow key on that button chose an
// option.
import { useTranslations } from "next-intl";
import { useId, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { useDisclosure, useRovingRadioGroup } from "@/components/ds/behaviour";
import { Button } from "@/components/ds/Button";
import { NameOption, UnavailableNotes } from "./NameOption";
import { OptionGroup } from "./OptionGroup";
import { firstChoice, listsNamesOnly, radioOptions, splitAtMax, type SwatchOption } from "./options";
import { Swatch, type SwatchSize } from "./Swatch";

/** What a server component may give the group: view data only, which crosses into this client component. */
export interface SwatchGroupFields {
  /** The group's name, in the page's language; «Χρώμα» (ds.colour) when left out or empty, as the template's default. */
  readonly legend?: string;
  /** The options, in the record's order; none renders nothing. */
  readonly options: readonly SwatchOption[];
  /** The chips' size; a group of names has no chips. */
  readonly size?: SwatchSize;
  /**
   * How many swatches show before «Εμφάνιση όλων (n)»: a positive whole number. Left out, all of up to eight, else
   * eight. A group of names shows every name, as the preview shows Fantini Nostromo's ten.
   */
  readonly max?: number;
  /** The option chosen first, or null for none; left out, the first option that can be chosen. */
  readonly defaultValue?: string | null;
  /** A prototype addition (round 15): the chips' slot for next/image, which then loads them lazily (Swatch). */
  readonly imageSizes?: string;
}

export interface SwatchGroupProps extends SwatchGroupFields {
  /** The chosen option when a client parent holds the choice (the range selector, M-6); null for none. */
  readonly value?: string | null;
  readonly onValueChange?: (value: string) => void;
}

/** The value bundle.js gives the rest when it shows it: its options then flow in the group's row. */
const REST_STYLE = { display: "contents" } as const;

/** The group's keys, taken from its radios only: «Εμφάνιση όλων» sits in the group too. */
function fromRadios(onKeyDown: (event: KeyboardEvent<HTMLElement>) => void): (event: KeyboardEvent<HTMLElement>) => void {
  return (event) => {
    if (event.target instanceof Element && event.target.closest('[role="radio"]') !== null) onKeyDown(event);
  };
}

interface SwatchRestProps {
  /** How many options the whole group has, for the button's label. */
  readonly count: number;
  /** The swatches past the maximum. */
  readonly children: ReactNode;
}

/** tpl.swatchGroup's rest and its «Εμφάνιση όλων (n)» button, which shows and hides it (bundle.js, data-ad-showrest). */
function SwatchRest({ count, children }: SwatchRestProps): ReactElement {
  const t = useTranslations("tpl.swatchGroup");
  const rest = useDisclosure();
  const { "aria-expanded": expanded, onClick } = rest.buttonProps;
  return (
    <>
      <div className="ad-swatches__rest" hidden={rest.panelProps.hidden} style={REST_STYLE}>
        {children}
      </div>
      <Button variant="ghost" className="ad-swatches__more" behaviour={{ "aria-expanded": expanded, onClick }}>
        {t("showAll", { count: String(count) })}
      </Button>
    </>
  );
}

export function SwatchGroup({ legend, options, size, max, defaultValue, value, onValueChange, imageSizes }: SwatchGroupProps): ReactElement | null {
  const ds = useTranslations("ds");
  const legendId = useId();
  const group = useRovingRadioGroup({
    options: radioOptions(options),
    value,
    defaultValue: defaultValue === undefined ? firstChoice(options) : defaultValue,
    onValueChange,
  });
  const { shown, rest } = splitAtMax(options, max);
  if (options.length === 0) return null;
  const groupProps = { ...group.groupProps, onKeyDown: fromRadios(group.groupProps.onKeyDown), "aria-labelledby": legendId };
  const swatch = (option: SwatchOption): ReactElement => (
    <Swatch key={option.value} option={option} size={size} radio={group.radioProps(option.value)} imageSizes={imageSizes} />
  );
  const choice = options.find((option) => option.value === group.value)?.name ?? "";
  return (
    <OptionGroup legendId={legendId} legend={legend || ds("colour")} choice={choice}>
      {listsNamesOnly(options) ? (
        <>
          <div className="ad-segmented" {...groupProps}>
            {options.map((option) => (
              <NameOption key={option.value} option={option} radio={group.radioProps(option.value)} />
            ))}
          </div>
          <UnavailableNotes options={options} />
        </>
      ) : (
        <div className="ad-swatches" {...groupProps}>
          {shown.map(swatch)}
          {rest.length > 0 ? <SwatchRest count={options.length}>{rest.map(swatch)}</SwatchRest> : null}
        </div>
      )}
    </OptionGroup>
  );
}
