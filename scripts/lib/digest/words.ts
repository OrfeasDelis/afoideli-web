// The site's one list of the words the makers print in English or Italian inside the values a page shows, with their Greek
// (round 17: the owner's answers of 22 November, «Add Greek for the words; figures and names stay as printed», for
// technical values and headings and for sizes; wave 8, RD-16: one list and one function, where wave 6 kept a list in code
// for the tables and one in each sidecar for the sizes). Each entry is a word or a phrase in every form a source prints
// it, its Greek, and where it is printed (the proof of its meaning, for the owner's review). A form is replaced only where
// it stands as a whole word (no letter or digit touching it), in the capitals it is printed in, and every other character
// is kept, so figures, units, classes, codes, norms, names and punctuation stay as printed; the English page shows the
// printed text. A word whose meaning a source does not make certain is not listed, and stays as printed: Mutina's «Sp»,
// the abbreviation «min», the pendulum's «slider 96». The technical tables apply it to every heading and value the
// sidecar's glossary does not give whole (technical.ts); the sizes, where a sidecar opts in (sizeWords, size-words.ts).
import { escapeRegExp } from "./text.ts";

export interface SiteWord {
  /** The word or phrase, in each form the sources print it. */
  readonly printed: readonly string[];
  /** Its Greek. */
  readonly el: string;
  /** Where it is printed, and what makes its meaning certain. */
  readonly where: string;
}

export const SITE_WORDS: readonly SiteWord[] = [
  {
    printed: ["Value required"],
    el: "Απαιτούμενη τιμή",
    where: "The heading of the column of required values: Mutina's sheets print «VALUE REQUIRED / VALORE PRESCRITTO» (DIN catalogue page 88; Emisferi, Faces & Figures and Body technical features), Euval's «Norm required values» (Matheria's colour sheets).",
  },
  {
    printed: ["and"],
    el: "και",
    where: "Mutina DIN, catalogue page 88, slip resistance: «R10 15x15 and 7,4x15 – Matt».",
  },
  {
    printed: ["Matt", "matt"],
    el: "ματ",
    where: "Mutina DIN, catalogue page 88: the finish the slip, DCOF and pendulum values are measured on («– Matt», «> 0,77 matt»); the Faces & Figures record already gives «R11 Matt» as «R11 ματ».",
  },
  {
    printed: ["su rete / on net"],
    el: "σε πλέγμα",
    where: "Mutina DIN, catalogue page 88: «30,2x30,2 su rete / on net», the 30,2·30,2 cm sheet of small tiles on a net, which the page's packing table prints «net 30,2·30,2 cm (7,4·7,4 cm)».",
  },
  {
    printed: ["asciutto/dry"],
    el: "στεγνό",
    where: "Mutina DIN, catalogue page 88, BS 7976-2: «53 asciutto/dry - Matt» (Italian and English, the same word).",
  },
  {
    printed: ["bagnato/wet"],
    el: "υγρό",
    where: "Mutina DIN, catalogue page 88, BS 7976-2: «38 bagnato/wet - Matt» (Italian and English, the same word).",
  },
  {
    printed: ["GRUPPO"],
    el: "ομάδα",
    where: "Kronos Pierre Vive, catalogue PDF page 69: «… COMPLIANT WITH STANDARDS … UNI EN 14411 G - GRUPPO BIA», the Italian word for the standard's group BIa.",
  },
  {
    printed: ["width"],
    el: "πλάτος",
    where: "Original Parquet Impregnati: its sizes print «width 190 mm. – length 1.900 mm**» (the English page and the sheet), the width of a plank (round 17, wave 6).",
  },
  {
    printed: ["length"],
    el: "μήκος",
    where: "Original Parquet Impregnati: its sizes print «width 190 mm. – length 1.900 mm**», the length of a plank (round 17, wave 6).",
  },
];

export interface GreekWords {
  /** The printed text with each listed form in Greek, every other character as printed. */
  readonly el: string;
  /** The forms found, each once, in order of first appearance. */
  readonly words: readonly string[];
}

/** Every form as a whole word: no letter or digit before or after it; the longest form first. */
function formsPattern(words: readonly SiteWord[]): RegExp {
  const forms = words.flatMap((word) => word.printed).sort((a, b) => b.length - a.length || a.localeCompare(b));
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${forms.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}])`, "gu");
}

const PATTERN = formsPattern(SITE_WORDS);
const GREEK: ReadonlyMap<string, string> = new Map(SITE_WORDS.flatMap((word) => word.printed.map((form) => [form, word.el] as const)));

/** A printed text with the list's words in Greek, and the forms it found. */
export function greekWords(printed: string): GreekWords {
  const found: string[] = [];
  const el = printed.replace(PATTERN, (form) => {
    if (!found.includes(form)) found.push(form);
    return GREEK.get(form) ?? form;
  });
  return { el, words: found };
}

/** The list's entry for a printed form. */
export function wordOf(form: string): SiteWord | undefined {
  return SITE_WORDS.find((word) => word.printed.includes(form));
}
