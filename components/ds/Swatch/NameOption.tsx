// An option listed by its name only, as one radio of the system's segmented control (bundle.css .ad-segmented, as
// tpl.explorer writes its surfaces; the Swatch preview's Fantini Nostromo finishes): a swatch group's form when the
// supplier gives no material images (Swatch README, content rules). Its note follows the name after a middle dot, as the
// InfoPanel README writes «Άλλη επιφάνεια Kronos · Κατόπιν ερωτήματος», so that unavailable and unknown options keep
// their words; the chosen option is filled in ink, and an unavailable one is aria-disabled. Round 17 (A-14): an unavailable
// option shows its name only, its reason kept in its accessible name (aria-label, which begins with the visible name); the group states each reason once under
// the control (UnavailableNotes), so six options no longer repeat one sentence six times.
import type { ReactElement } from "react";
import type { RadioProps } from "@/components/ds/behaviour";
import type { SwatchOption } from "./options";
import { useOptionNote } from "./useOptionNote";

export interface NameOptionProps {
  readonly option: SwatchOption;
  /** What the group's radio hook gives the option (step 1.8): its state, tab stop, ref and click. */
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
