// A swatch group's options as a view gives them (the original package's Option, in
// design-system/vendor/components/index.d.ts), and the rules the original tpl.swatchGroup and Swatch README apply to
// them: which option is chosen first, which wait behind «Εμφάνιση όλων (n)», and when the group lists names only.
import type { RadioOption } from "@/components/ui/behaviour";
import type { ImageView } from "@/components/ui/types";

/**
 * What the source says of an option, the content rules' three states: documented, it lists this exact option;
 * unavailable, it says the option does not exist; unknown, it is silent, so the option reads «Κατόπιν ερωτήματος» and
 * can be chosen, to become a question in the enquiry.
 */
export type SwatchStatus = "documented" | "unavailable" | "unknown";

/** One option of a swatch group, as a view gives it: in the page's language, with its material image. */
export interface SwatchOption {
  /** The option's id: the value the group chooses. */
  readonly value: string;
  /** The name exactly as the manufacturer writes it (Morvan, Matt British Gold PVD). */
  readonly name: string;
  /**
   * The manufacturer's material image, or null: never a painted colour. The chip is decorative, since the name labels
   * the option, so the image's alt text is not used.
   */
  readonly swatch: ImageView;
  /** Documented when left out, as the template reads an option without one. */
  readonly status?: SwatchStatus;
  /** A line under the name, in the page's language: «Όχι σε 120×120», «Όπως στη φωτογραφία». */
  readonly note?: string;
}

/** The original Swatch README: a group of more than eight options shows the first eight, then «Εμφάνιση όλων (n)». */
const SHOW_ALL_ABOVE = 8;

/** The options as the radio group hook takes them: an unavailable option is never chosen. */
export function radioOptions(options: readonly SwatchOption[]): readonly RadioOption[] {
  return options.map(({ value, status }) => ({ value, disabled: status === "unavailable" }));
}

/**
 * The option chosen when the view chooses none: the original tpl.swatchGroup chooses the first option, and this the
 * first one that can be chosen, so that the legend never names an unavailable option as the choice.
 */
export function firstChoice(options: readonly SwatchOption[]): string | null {
  return options.find((option) => option.status !== "unavailable")?.value ?? null;
}

/**
 * True when no option has a material image: the group then lists names only (the original Swatch README: «if none
 * exist, list names only»), as the original preview lists Fantini Nostromo's finishes, since an empty chip for every
 * option would read as a colour.
 */
export function listsNamesOnly(options: readonly SwatchOption[]): boolean {
  return options.every((option) => !option.swatch?.src);
}

/** The options a group shows at first, and the rest that «Εμφάνιση όλων (n)» shows. */
export interface SwatchSplit {
  readonly shown: readonly SwatchOption[];
  readonly rest: readonly SwatchOption[];
}

/**
 * The first `max` options, and the rest; with no maximum, all of up to eight options, else the first eight. A maximum
 * that is not a positive whole number throws: the template's `opts.max ?` would read 0 as no maximum and slice from the
 * end for a negative one.
 */
export function splitAtMax(options: readonly SwatchOption[], max?: number): SwatchSplit {
  if (max !== undefined && (!Number.isInteger(max) || max < 1)) {
    throw new RangeError(`A swatch group shows a positive whole number of options before the rest, not ${max}`);
  }
  const limit = max ?? (options.length > SHOW_ALL_ABOVE ? SHOW_ALL_ABOVE : options.length);
  return { shown: options.slice(0, limit), rest: options.slice(limit) };
}
