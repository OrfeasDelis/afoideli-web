// An option listed by its name only, as one radio of the system's segmented control (bundle.css .ad-segmented, as
// tpl.explorer writes its surfaces; the Swatch preview's Fantini Nostromo finishes): a swatch group's form when the
// supplier gives no material images (Swatch README, content rules). Its note follows the name after a middle dot, as the
// InfoPanel README writes «Άλλη επιφάνεια Kronos · Κατόπιν ερωτήματος», so that unavailable and unknown options keep
// their words; the chosen option is filled in ink, and an unavailable one is aria-disabled.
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
  return (
    <button type="button" {...radio}>
      {note ? `${option.name} · ${note}` : option.name}
    </button>
  );
}
