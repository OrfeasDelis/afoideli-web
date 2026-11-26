// The line under an option's name (the original tpl.swatch, and the non-colour cues of
// design-system/vendor/30-accessibility.md): the view's note, else the words
// of the option's state. An unavailable option reads «Μη διαθέσιμο», as the template writes it, beside its diagonal
// stroke; an unknown one reads «Κατόπιν ερωτήματος» (ds.onRequest), beside its dashed outline and plus icon, which the
// accessibility document lists as its cue and the template leaves to the data.
import { useTranslations } from "next-intl";
import type { SwatchOption } from "./options";

export type OptionNote = (option: SwatchOption) => string | undefined;

export function useOptionNote(): OptionNote {
  const ds = useTranslations("ds");
  const swatch = useTranslations("tpl.swatch");
  return ({ note, status }) => {
    if (note) return note;
    if (status === "unavailable") return swatch("unavailable");
    return status === "unknown" ? ds("onRequest") : undefined;
  };
}
