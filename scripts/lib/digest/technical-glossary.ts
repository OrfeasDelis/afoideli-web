// The site's one glossary of the words the makers print inside technical values and column headings (round 17, wave 6:
// the owner's answer of 22 November, «Add Greek for the words; figures and names stay as printed»). Each entry is a word
// or a phrase in every form a source prints it, its Greek, and where it is printed (the proof of its meaning, for the
// owner's review). The digest gives a technical value or a column heading its Greek through this list only where the
// sidecar's glossary has no Greek for the whole printed text: a form is replaced only where it stands as a whole word (no
// letter or digit touching it), in the capitals it is printed in, and every other character is kept, so figures, units,
// classes, codes, norms, names and punctuation stay as printed. The English page shows the printed text. A word whose
// meaning a source does not make certain is not listed, and stays as printed: Mutina's «Sp», the abbreviation «min», the
// pendulum's «slider 96»; so does a maker's article designation, which a visitor quotes in a request (Antonio Lupi's
// «STREET240 prof. 40», as its configurations table also prints it).

export interface TechnicalWord {
  /** The word or phrase, in each form the sources print it. */
  readonly printed: readonly string[];
  /** Its Greek. */
  readonly el: string;
  /** Where it is printed, and what makes its meaning certain. */
  readonly where: string;
}

export const TECHNICAL_WORDS: readonly TechnicalWord[] = [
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
];

export interface GreekWords {
  /** The printed text with each listed form in Greek, every other character as printed. */
  readonly el: string;
  /** The forms found, each once, in order of first appearance. */
  readonly words: readonly string[];
}

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every form as a whole word: no letter or digit before or after it; the longest form first. */
function formsPattern(words: readonly TechnicalWord[]): RegExp {
  const forms = words.flatMap((word) => word.printed).sort((a, b) => b.length - a.length || a.localeCompare(b));
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${forms.map(escaped).join("|")})(?![\\p{L}\\p{N}])`, "gu");
}

const PATTERN = formsPattern(TECHNICAL_WORDS);
const GREEK: ReadonlyMap<string, string> = new Map(TECHNICAL_WORDS.flatMap((word) => word.printed.map((form) => [form, word.el] as const)));

/** A printed value or heading with the glossary's words in Greek, and the forms it found. */
export function greekWords(printed: string): GreekWords {
  const found: string[] = [];
  const el = printed.replace(PATTERN, (form) => {
    if (!found.includes(form)) found.push(form);
    return GREEK.get(form) ?? form;
  });
  return { el, words: found };
}

/**
 * The sentence the record's unknown holds when its technical table's Greek translates printed words, in the way the
 * records mark translated copy for the owner: each word as printed and its Greek, once, in order of first appearance.
 */
export function technicalNote(forms: readonly string[]): readonly string[] {
  const entries = forms.reduce<readonly TechnicalWord[]>((list, form) => {
    const word = TECHNICAL_WORDS.find((entry) => entry.printed.includes(form));
    return word === undefined || list.includes(word) ? list : [...list, word];
  }, []);
  if (entries.length === 0) return [];
  const pairs = entries.map((word) => {
    const used = word.printed.filter((form) => forms.includes(form)).map((form) => `«${form}»`);
    return `${used.join(", ")} as «${word.el}»`;
  });
  const listed = pairs.length === 1 ? pairs[0] : `${pairs.slice(0, -1).join(", ")} and ${pairs[pairs.length - 1]}`;
  return [
    `The source prints no Greek: on the Greek page the technical table gives the printed words ${listed}, through the site's technical glossary (scripts/lib/digest/technical-glossary.ts); figures, units, classes, codes, norms and names stay as printed, and the English page shows the table as printed. The Greek awaits the owner's review.`,
  ];
}
