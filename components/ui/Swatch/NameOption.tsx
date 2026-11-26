// An option listed by its name only, as one radio of the segmented control (.ad-segmented, as the original
// tpl.explorer writes its surfaces and the original Swatch preview lists Fantini Nostromo's finishes): a swatch group's
// form when the supplier gives no material images, since the content rules forbid a painted chip in their place. Its
// note follows the name after a middle dot, as the original InfoPanel README writes «Άλλη επιφάνεια Kronos · Κατόπιν
// ερωτήματος», so that unknown options keep their words; the chosen option is filled in ink, and an unavailable one is
// aria-disabled. An unavailable option shows its name only, its reason kept in its accessible name (aria-label, which
// begins with the visible name); the group states each reason once under the control (UnavailableNotes), so that a
// group with many unavailable options does not repeat one sentence for each.
import type { ReactElement } from "react";
import type { RadioProps } from "@/components/ui/behaviour";
import type { SwatchOption } from "./options";
import { useOptionNote } from "./useOptionNote";

export interface NameOptionProps {
  readonly option: SwatchOption;
  /** What the group's radio hook gives the option: its state, tab stop, ref and click. */
  readonly radio: RadioProps;
}

export function NameOption({ option, radio }: NameOptionProps): ReactElement {
  const note = useOptionNote()(option);
  if (option.status === "unavailable" && note) {
    return (
      <button type="button" {...radio} aria-label={`${option.name} · ${note}`}>
        {option.name}
      </button>
    );
  }
  return (
    <button type="button" {...radio}>
      {note ? `${option.name} · ${note}` : option.name}
    </button>
  );
}

/** Each distinct reason the group's unavailable options give, once, under the control; nothing when none is unavailable. */
export function UnavailableNotes({ options }: { readonly options: readonly SwatchOption[] }): ReactElement | null {
  const noteOf = useOptionNote();
  const notes = [...new Set(options.filter((option) => option.status === "unavailable").map((option) => noteOf(option)).filter((note): note is string => Boolean(note)))];
  if (notes.length === 0) return null;
  return (
    <p className="ad-optiongroup__note" aria-hidden="true">
      {notes.join(" ")}
    </p>
  );
}
