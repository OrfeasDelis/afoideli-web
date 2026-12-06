// The site's one list of the words the makers print in English or Italian inside the values a page shows, with their
// Greek: by the owner's decision such words read in Greek on Greek pages, figures and names as printed, in technical
// values and headings and in sizes, and one list serves them all, so that a word reads the same in every record. Each
// entry is a word or a phrase in every form a source prints it, its Greek, and where it is printed (the proof of its
// meaning, for the owner's review). A form is replaced only where it stands as a whole word (no letter or digit
// touching it), in the capitals it is printed in, and every other character is kept, so figures, units, classes, codes,
// norms, names and punctuation stay as printed; the English page shows the printed text. A word whose meaning a source
// does not make certain is not listed, and stays as printed: Mutina's «Sp», the abbreviation «min», the pendulum's
// «slider 96». The technical tables apply it to every heading and value the sidecar's glossary does not give whole
// (technical.ts); the sizes, where a sidecar opts in (sizeWords, size-words.ts); a key fact written as printed, a
// product's spec and a configurations column, where the sidecar marks it `words: true`. A form is added to the list
// only with its proof, and a phrase is listed whole where its words alone would reach the tables of other records.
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
    printed: ["RIGID PANELS"],
    el: "Άκαμπτα πάνελ",
    where: "4Design's line pages (Arch, Wave, Milled, Deco laser, Quadra, Geometric cover), under the standard sizes: «RIGID PANELS 3000 (GRAIN DIRECTION) × 1200 MM», the rigid MDF or plywood panel their technical sheets call «Rigid support» (round 17, wave 8: the owner's answer «Yes, the same rule» for 4Design's size lines).",
  },
  {
    printed: ["FLEXIBLE PANELS"],
    el: "Εύκαμπτα πάνελ",
    where: "4Design's Arch page, under the standard sizes: «FLEXIBLE PANELS 3000 (GRAIN DIRECTION) × 1200 MM», the panel its sheets call «Flexible support», which bends to the radius the page prints.",
  },
  {
    printed: ["SHEETS"],
    el: "Φύλλα",
    where: "4Design's line pages (Arch, Deco laser, Quadra), under the standard sizes: «SHEETS 3130 (GRAIN DIRECTION) × 1220 MM», the wooden sheets on a 0,3 mm TNT backing that their technical sheets size as «Wooden sheets».",
  },
  {
    printed: ["GRAIN DIRECTION"],
    el: "κατεύθυνση νερών",
    where: "4Design's line pages: «3000 (GRAIN DIRECTION) × 1200 MM», the length along the wood's grain; the technical sheets print the same size as «3000 (vena/grain) x 1200 mm».",
  },
  {
    printed: ["vuoto", "empty"],
    el: "κενό",
    where: "4Design's technical sheets, mill spacing: «18 mm (3 vuoto + 15 pieno) / (3 empty + 15 full)», in Italian and English, the width of a milled groove (round 17, wave 8: the owner's answer «Yes, the same rule» for 4Design's mill spacing).",
  },
  {
    printed: ["pieno", "full"],
    el: "πλήρες",
    where: "4Design's technical sheets, mill spacing: «18 mm (3 vuoto + 15 pieno) / (3 empty + 15 full)», the solid width left between two grooves; «κενό» and «πλήρες» are the Greek pair for void and solid.",
  },
  {
    printed: ["prof."],
    el: "βάθος",
    where: "Antonio Lupi Street's technical sheet (street_st_web), on every configuration page, in the Italian «Articolo:» and the English «Article:» line alike: «STREET240 prof. 40 + STREET4045/STREET4054 prof. 40», the Italian «profondità» shortened; the plan drawn on the same page is 40 deep on page 1 («prof. 40») and 47 deep on page 2 («prof. 47»), and the tap holes' pages 45 and 46 head their columns the same way (round 17, wave 8: the owner's answer «Yes, the same rule» for Street's «prof.»).",
  },
  {
    printed: ["OFF CENTER SINK"],
    el: "Νιπτήρας εκτός κέντρου",
    where: "Antonio Lupi Street's technical sheet (street_st_web), the type line of pages 1 to 8 and 17 to 20: «LAVABO DECENTRATO / OFF CENTER SINK», the basin set off the top's centre, as each page's plan draws it (round 17, wave 9: the owner's answer «Greek words through the same list, as in the technical tables» for Street's configurations).",
  },
  {
    printed: ["CENTERED SINK"],
    el: "Νιπτήρας στο κέντρο",
    where: "Antonio Lupi Street's technical sheet, the type line of pages 9 to 16 and 21 to 24: «LAVABO CENTRATO / CENTERED SINK», the basin at the top's centre.",
  },
  {
    printed: ["DOUBLE SINK"],
    el: "Διπλός νιπτήρας",
    where: "Antonio Lupi Street's technical sheet, the type line of pages 25 to 36: «LAVABO DOPPIO / DOUBLE SINK», a top with two basins («Top with double integrated sink»).",
  },
  {
    printed: ["WITH CANAL"],
    el: "με κανάλι",
    where: "Antonio Lupi Street's technical sheet, the type line of pages 17 to 24 and 33 to 36: «… CON CANALE / … WITH CANAL», the back channel the same pages' description prints («con canale posteriore / with back canal»).",
  },
  {
    printed: ["TOP WITH BACKSPLASH"],
    el: "Επιφάνεια με ποδιά",
    where: "Antonio Lupi Street's technical sheet, the type line of pages 37 to 44: «TOP CON ALZATA / TOP WITH BACKSPLASH», the top with an upstand against the wall.",
  },
  {
    printed: ["WITH CLOSED SIDES"],
    el: "Με κλειστά πλαϊνά",
    where: "Antonio Lupi Street's technical sheet, the fitting line of pages 5 to 8, 13 to 16, 19, 20, 23, 24, 29, 31, 32, 35, 36 and 41 to 44: «CON FIANCHI DI CHIUSURA / WITH CLOSED SIDES», the top closed by side panels, as the pages' pictograms draw it.",
  },
  {
    printed: ["TOP WITH CLOSED SIDES"],
    el: "Επιφάνεια με κλειστά πλαϊνά",
    where: "Antonio Lupi Street's technical sheet, the fitting line of page 30: «TOP CON FIANCHI DI CHIUSURA / TOP WITH CLOSED SIDES».",
  },
  {
    printed: ["WITHIN WALLS"],
    el: "Μεταξύ τοίχων",
    where: "Antonio Lupi Street's technical sheet, the fitting line of pages 1 to 4, 9 to 12, 17, 18, 21, 22, 33, 34 and 37 to 40 (25 to 28 misprint it, and the table shows it): «IN NICCHIA / WITHIN WALLS», the top fitted in a niche between two walls, as the pages' pictograms draw it.",
  },
  {
    printed: ["Left version"],
    el: "Αριστερή εκδοχή",
    where: "Antonio Lupi Street's technical sheet, pages 1 to 8 and 17 to 20: «Versione sinistra - Left version».",
  },
  {
    printed: ["Power supply"],
    el: "Ηλεκτρική τροφοδοσία",
    where: "Antonio Lupi Street's technical sheet, pages 17 to 24 and 33 to 36: «Alimentazione elettrica DC 12V / Power supply DC 12V»; the current and voltage stay as printed.",
  },
  {
    printed: ["Marble as per our samples or Moodlight"],
    el: "Μάρμαρο σύμφωνα με τα δείγματα του κατασκευαστή ή Moodlight",
    where: "Antonio Lupi Street's technical sheet, every configuration page but 23: «Materiale: Marmo come da nostro campionario o Moodlight. / Material: Marble as per our samples or Moodlight.»; «our» is the maker's own, so the Greek says «του κατασκευαστή»; Moodlight, the maker's name for its material, stays as printed.",
  },
  {
    printed: ["Marble or Moodlight"],
    el: "Μάρμαρο ή Moodlight",
    where: "Antonio Lupi Street's technical sheet, page 23: «Marmo o Moodlight / Marble or Moodlight»; Moodlight stays as printed.",
  },
  {
    printed: ["NO"],
    el: "Όχι",
    where: "Antonio Lupi Street's technical sheet, every configuration page: «Troppopieno: NO / Overflow: NO», a whole cell. The one short form of the list: every table that prints it inside a longer value (Kronos Pierre Vive's «NO DAMAGE») gives that value whole in its glossary, which comes first.",
  },
  {
    printed: ["STANDARD MDF"],
    el: "Απλό MDF",
    where: "4Design's seven line pages, under «Available substrates»: «STANDARD MDF», the plain MDF panel the Geometric cover sheet prints «Pannello MDF standard / Standard MDF panel» (4Design_GEOMETRIC_COVER.pdf, page 1) (round 17, wave 9: the owner's answer «Greek words here too» for 4Design's substrates and finish types).",
  },
  {
    printed: ["FIRE-RETARDANT MDF"],
    el: "Βραδύκαυστο MDF",
    where: "4Design's seven line pages, under «Available substrates»: «FIRE-RETARDANT MDF», the panel the technical sheets print «Pannello MDF Ignifugo / MDF panel Fireproof» (ARCH_8SET.pdf, page 39, «Materiali e finiture / Material and finishes»).",
  },
  {
    printed: ["MOISTURE-RESISTANT MDF"],
    el: "Ανθυγρό MDF",
    where: "4Design's seven line pages, under «Available substrates»: «MOISTURE-RESISTANT MDF», the panel the technical sheets print «Pannello MDF … Idrofugo / MDF panel … Waterproof» (ARCH_8SET.pdf, page 39).",
  },
  {
    printed: ["BLACK-CORE MDF"],
    el: "MDF με μαύρο πυρήνα",
    where: "4Design's seven line pages, under «Available substrates»: «BLACK-CORE MDF», the panel the technical sheets print «Pannello MDF pasta nera / Black MDF panel», MDF black through its mass (ARCH_8SET.pdf, page 39; 4Design_GEOMETRIC_COVER.pdf, page 1).",
  },
  {
    printed: ["PLYWOOD"],
    el: "Κόντρα πλακέ",
    where: "4Design's Arch, Wave and Milled pages, under «Available substrates»: «PLYWOOD», the panel the technical sheets print «Pannello multistrato di betulla / Birch plywood panel» (ARCH_8SET.pdf, page 39).",
  },
  {
    printed: ["NON-WOVEN FABRIC"],
    el: "Μη υφασμένο ύφασμα",
    where: "4Design's Arch, Wave, Milled, Deco laser, Quadra and Bark pages, under «Available substrates»: «NON-WOVEN FABRIC (NWF)», the support the technical sheets print «TNT tessuto non tessuto precollato / Pre-glued non-woven fabric TNT» (ARCH_8SET.pdf, page 39; BARK_4DESIGN.pdf, page 7); the abbreviation stays as printed.",
  },
  {
    printed: ["RECONSTITUTED WOOD VENEER"],
    el: "Ανασυνθεμένος καπλαμάς ξύλου",
    where: "4Design's seven line pages, under «Finishes»: «RECONSTITUTED WOOD VENEER», which the technical sheets print «finiture di precomposto di legno / reconstituted veneer finishes» (ARCH_8SET.pdf, page 40; BARK_4DESIGN.pdf, page 7).",
  },
  {
    printed: ["NATURAL WOOD VENEER"],
    el: "Φυσικός καπλαμάς ξύλου",
    where: "4Design's Geometric cover page, under «Finishes»: «NATURAL WOOD VENEER», the finish its sheets print «Tranciato di legno / Wood veneers» (4Design_GEOMETRIC_COVER.pdf, page 1).",
  },
  {
    printed: ["BAMBOO"],
    el: "Μπαμπού",
    where: "4Design's Arch, Wave and Milled pages, under «Finishes»: «BAMBOO», which the technical sheets print «bamboo ecrù / ecrù bamboo» (ARCH_8SET.pdf, page 40).",
  },
  {
    printed: ["RAW MDF"],
    el: "Ακατέργαστο MDF",
    where: "4Design's Arch, Wave and Milled pages, under «Finishes»: «RAW MDF», the bare panel the technical sheets describe as «forniti grezzi e levigati, pronti per la verniciatura / supplied unfinished and sanded, ready for painting» (ARCH_8SET.pdf, page 40).",
  },
  {
    printed: ["MELAMINE FINISH"],
    el: "Φινίρισμα μελαμίνης",
    where: "4Design's Geometric cover page, under «Finishes»: «MELAMINE FINISH», the finish its sheets print «Melamminico / Melamine paper» (4Design_GEOMETRIC_COVER.pdf, page 3).",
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
  {
    printed: ["Porcelain Body"],
    el: "Πορσελανάτο",
    where: "WOW Design Sweet Bars: its catalogue's technical tables are headed «Porcelain Body» and «White Body» (PDF page 22), the two bodies its page's PRODUCT line prints; the Greek is the material line's of every WOW record (GLOSSARY.md: «Porcelain body» → «Πορσελανάτο»), review 1 of 6 December 2026.",
  },
  {
    printed: ["White Body"],
    el: "Λευκή μάζα",
    where: "WOW Design Sweet Bars: the heading of its catalogue's white-body technical table (PDF page 22); the Greek is the material line's of every WOW record (GLOSSARY.md: «White body» → «Λευκή μάζα»), review 1 of 6 December 2026.",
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

/** The words found, as a sentence lists them: each entry's forms as printed and its Greek, once, in order of first appearance. */
export function wordPairs(forms: readonly string[]): string | null {
  const entries = forms.reduce<readonly SiteWord[]>((list, form) => {
    const word = wordOf(form);
    return word === undefined || list.includes(word) ? list : [...list, word];
  }, []);
  if (entries.length === 0) return null;
  const pairs = entries.map((word) => {
    const used = word.printed.filter((form) => forms.includes(form)).map((form) => `«${form}»`);
    return `${used.join(", ")} as «${word.el}»`;
  });
  return pairs.length === 1 ? (pairs[0] ?? null) : `${pairs.slice(0, -1).join(", ")} and ${pairs[pairs.length - 1]}`;
}

/**
 * The record's unknown sentence when a part of it other than its technical table gives printed words their Greek:
 * `what` names the part and its verb («the key facts give», «the configurations table gives», «its facts give»).
 */
export function wordsNote(what: string, forms: readonly string[]): readonly string[] {
  const listed = wordPairs(forms);
  if (listed === null) return [];
  return [
    `The source prints no Greek: on the Greek page ${what} the printed words ${listed}, through the site's word list (scripts/lib/digest/words.ts); figures, units, codes and names stay as printed, and the English page shows them as printed. The Greek awaits the owner's review.`,
  ];
}
