// The Greek wording of the Scavolini Poetica compositions. Scavolini's Greek page prints Greek for the collection's
// introduction, tagline and statements, and the importer reads that from the records (printedIntroEl, factsEl). It prints
// the composition captions, the fourth must-have, the second introduction paragraph and the door descriptions in English
// only, and its catalogue (Italian, English, French, German, Spanish, Russian and Chinese) has no Greek: those are the
// supplier's English, translated here as the user chose (2026-10-08). Each Greek string follows its printed English one,
// nothing is added, and names, SCAV codes and profile codes stay as Scavolini writes them. A printed string that is not in
// a table stops the import (translate.ts), so a new composition cannot slip in with a guessed word.
import { NBSP } from "./translate.ts";
import type { L, Table } from "./types.ts";

// ---------------------------------------------------------------- parts of a composition

const WOODEN_FRAME_DOOR = "Ξύλινη πόρτα με πλαίσιο";
const DOOR = "Πόρτα";
const GLASS_DOOR = "Γυάλινη πόρτα";

/** The legend's parts of a composition: the printed English in capitals, and the Greek. */
export const ROLES: Readonly<Record<string, L>> = {
  "WOODEN FRAME DOOR": { el: WOODEN_FRAME_DOOR, en: "Wooden frame door" },
  DOOR: { el: DOOR, en: "Door" },
  "GLASS DOOR": { el: GLASS_DOOR, en: "Glass door" },
  STRUCTURE: { el: "Σκελετός", en: "Structure" },
  "DRAWERS AND BASKETS": { el: "Συρτάρια και καλάθια", en: "Drawers and baskets" },
};

// ---------------------------------------------------------------- types and captions

export const TYPES: Table = {
  exact: {
    "Composition with island": "Σύνθεση με νησίδα",
    "Linear composition": "Γραμμική σύνθεση",
    "Corner composition": "Γωνιακή σύνθεση",
    "U-shaped composition": "Σύνθεση σχήματος Π",
  },
};

/** The captions the page prints under each composition's photograph. */
export const DESCRIPTIONS: Table = {
  exact: {
    "Composition with island, Pecan Ash wooden frame doors and Space Black microdecor PET doors":
      "Σύνθεση με νησίδα, ξύλινες πόρτες με πλαίσιο Pecan Ash και πόρτες PET microdecor Space Black",
    "Linear composition, Rice Ash and Pecan Ash wooden frame doors with Satin finish Ribbed glass":
      "Γραμμική σύνθεση, ξύλινες πόρτες με πλαίσιο Rice Ash και Pecan Ash με ριγέ σατινέ γυαλί",
    "Corner composition, Dust decorative melamine and Perlage pearl-effect matt lacquered doors":
      "Γωνιακή σύνθεση, πόρτες από διακοσμητική μελαμίνη Dust και ματ λακαρισμένες πόρτες με εφέ περλέ Perlage",
    "Corner composition, Rice Ash wooden frame doors and Perlage pearl-effect matt lacquered doors":
      "Γωνιακή σύνθεση, ξύλινες πόρτες με πλαίσιο Rice Ash και ματ λακαρισμένες πόρτες με εφέ περλέ Perlage",
    "Linear composition, Rice Ash and Pecan Ash wooden frame doors": "Γραμμική σύνθεση, ξύλινες πόρτες με πλαίσιο Rice Ash και Pecan Ash",
    "Linear composition, Iron Grey Ash wooden frame doors and Diamond Cream porcelain stoneware":
      "Γραμμική σύνθεση, ξύλινες πόρτες με πλαίσιο Iron Grey Ash και πορσελανάτο Diamond Cream",
    "Corner composition, Rice Ash wooden frame doors, Iron Grey Ash and Rice Ash wooden frame doors with Satin finish Ribbed glass":
      "Γωνιακή σύνθεση, ξύλινες πόρτες με πλαίσιο Rice Ash, ξύλινες πόρτες με πλαίσιο Iron Grey Ash και Rice Ash με ριγέ σατινέ γυαλί",
    "Composition with island, Rice Ash wooden frame doors and Steel Stopsol glass doors":
      "Σύνθεση με νησίδα, ξύλινες πόρτες με πλαίσιο Rice Ash και γυάλινες πόρτες Steel Stopsol",
    "U-shaped composition, Pearl Gold microdecor PET doors, Matera Grey matt lacquered doors and Pecan Ash wooden frame doors":
      "Σύνθεση σχήματος Π, πόρτες PET microdecor Pearl Gold, ματ λακαρισμένες πόρτες Matera Grey και ξύλινες πόρτες με πλαίσιο Pecan Ash",
  },
};

// ---------------------------------------------------------------- the legend of a composition

const FRAME_WITH_GLASS = "με ριγέ σατινέ γυαλί";
const PEARL_MATT = "ματ λάκα με εφέ περλέ";

export const SPEC_VALUES: Readonly<Record<string, Table>> = {
  doorMaterial: {
    exact: {
      "WOODEN FRAME DOOR: Pecan Ash SCAV 1029; DOOR: Space Black SCAV 1031 microdecor PET": `${WOODEN_FRAME_DOOR}: Pecan Ash SCAV 1029· ${DOOR}: Space Black SCAV 1031 PET microdecor`,
      "WOODEN FRAME DOOR: Rice Ash SCAV 1028; WOODEN FRAME DOOR: Pecan Ash SCAV 1029 with Satin finish Ribbed glass": `${WOODEN_FRAME_DOOR}: Rice Ash SCAV 1028· ${WOODEN_FRAME_DOOR}: Pecan Ash SCAV 1029 ${FRAME_WITH_GLASS}`,
      "DOOR: Dust SCAV 873 decorative melamine; DOOR: Perlage SCAV 328 pearl-effect matt lacquered": `${DOOR}: Dust SCAV 873 διακοσμητική μελαμίνη· ${DOOR}: Perlage SCAV 328 ${PEARL_MATT}`,
      "WOODEN FRAME DOOR: Rice Ash SCAV 1028; DOOR: Perlage SCAV 328 pearl-effect matt lacquered": `${WOODEN_FRAME_DOOR}: Rice Ash SCAV 1028· ${DOOR}: Perlage SCAV 328 ${PEARL_MATT}`,
      "WOODEN FRAME DOOR: Rice Ash SCAV 1028; WOODEN FRAME DOOR: Pecan Ash SCAV 1029": `${WOODEN_FRAME_DOOR}: Rice Ash SCAV 1028· ${WOODEN_FRAME_DOOR}: Pecan Ash SCAV 1029`,
      "WOODEN FRAME DOOR: Iron Grey Ash SCAV 1030; DOOR: Diamond Cream porcelain stoneware": `${WOODEN_FRAME_DOOR}: Iron Grey Ash SCAV 1030· ${DOOR}: Diamond Cream πορσελανάτο`,
      "WOODEN FRAME DOOR: Rice Ash SCAV 1028; WOODEN FRAME DOOR: Iron Grey Ash SCAV 1030; WOODEN FRAME DOOR: Rice Ash SCAV 1028 and Satin finish Ribbed glass": `${WOODEN_FRAME_DOOR}: Rice Ash SCAV 1028· ${WOODEN_FRAME_DOOR}: Iron Grey Ash SCAV 1030· ${WOODEN_FRAME_DOOR}: Rice Ash SCAV 1028 και ριγέ σατινέ γυαλί`,
      "WOODEN FRAME DOOR: Rice Ash SCAV 1028; GLASS DOOR: Steel Stopsol SCAV 378_V": `${WOODEN_FRAME_DOOR}: Rice Ash SCAV 1028· ${GLASS_DOOR}: Steel Stopsol SCAV 378_V`,
      "DOOR: Pearl Gold SCAV 1033 microdecor PET; DOOR: Matera Grey SCAV 899 matt lacquered; WOODEN FRAME DOOR: Pecan Ash SCAV 1029": `${DOOR}: Pearl Gold SCAV 1033 PET microdecor· ${DOOR}: Matera Grey SCAV 899 ματ λάκα· ${WOODEN_FRAME_DOOR}: Pecan Ash SCAV 1029`,
    },
  },
  worktop: {
    exact: {},
    patterns: [
      // "2 cm thick Cosmolite Star Green, profile 3D59": thickness, the surface as printed (its material in Greek), profile code.
      [
        /^([\d.]+) cm thick (.+?)( porcelain stoneware| laminate)?, profile (.+)$/,
        (m) => {
          const material = m[3] === " porcelain stoneware" ? " πορσελανάτο" : (m[3] ?? "");
          const profile = (m[4] ?? "").replace(/(\d)\.(\d)/g, "$1,$2");
          return `Πάχος ${(m[1] ?? "").replace(".", ",")}${NBSP}cm, ${m[2]}${material}, προφίλ ${profile}`;
        },
      ],
    ],
  },
  handleSystem: {
    exact: {
      "Titanium recessed grip profile and plinth": "Χωνευτό προφίλ λαβής και πλίνθος: Titanium",
      "White recessed grip profile and plinth": "Χωνευτό προφίλ λαβής και πλίνθος: White",
      "Iron Grey recessed grip profile and plinth": "Χωνευτό προφίλ λαβής και πλίνθος: Iron Grey",
    },
  },
};

/** Specs whose printed value is a finish name with its SCAV code, which stays as printed. */
export const PASSTHROUGH_SPECS = ["carcass", "drawers"] as const;

export const FEATURES: Table = {
  exact: {
    "OVAL BREAKFAST BENCH: 4 cm thick Pecan Ash veneered, profile 1I": `Οβάλ πάγκος πρωινού: πάχος 4${NBSP}cm, Pecan Ash με καπλαμά, προφίλ 1I`,
    "ROUND BREAKFAST BENCH: 2 cm thick Pecan Ash veneered, profile 4N": `Στρογγυλός πάγκος πρωινού: πάχος 2${NBSP}cm, Pecan Ash με καπλαμά, προφίλ 4N`,
  },
};

export const DOWNLOAD_LABELS: Table = {
  exact: {
    "Download the catalogue": "Λήψη του καταλόγου",
    "DOWNLOAD THE COMPLETE COLOUR CHART": "Λήψη της πλήρους χρωματικής παλέτας",
  },
};

// ---------------------------------------------------------------- the collection

/** The door types of the catalogue's colour pages (54 to 59), printed in Italian: the Greek and the English of each. */
export const DOOR_GROUPS: Readonly<Record<string, L>> = {
  "STRUTTURA CUCINA": { el: "Σκελετός κουζίνας", en: "Kitchen structure" },
  "ANTA TELAIO LEGNO SP.2,3 CM": { el: `Πόρτα με ξύλινο πλαίσιο, πάχος 2,3${NBSP}cm`, en: `Wooden frame door, 2.3${NBSP}cm thick` },
  "ANTA TELAIO LEGNO/VETRO MILLERIGHE SP.2,3 CM": {
    el: `Πόρτα με ξύλινο πλαίσιο και ριγέ γυαλί, πάχος 2,3${NBSP}cm`,
    en: `Wooden frame door with ribbed glass, 2.3${NBSP}cm thick`,
  },
  "ANTA PET MICRODECOR SP.2,2 CM": { el: `Πόρτα PET microdecor, πάχος 2,2${NBSP}cm`, en: `PET microdecor door, 2.2${NBSP}cm thick` },
  "ANTA PET SP.2,2 CM": { el: `Πόρτα PET, πάχος 2,2${NBSP}cm`, en: `PET door, 2.2${NBSP}cm thick` },
  "ANTA LACCATO SP.2,2 CM": { el: `Λακαρισμένη πόρτα, πάχος 2,2${NBSP}cm`, en: `Lacquered door, 2.2${NBSP}cm thick` },
  "ANTA IMPIALLACCIATO SP.2,2 CM": { el: `Πόρτα με καπλαμά, πάχος 2,2${NBSP}cm`, en: `Veneered door, 2.2${NBSP}cm thick` },
  "ANTA IMPIALLACCIATO ECCIMERI SP.2,3 CM": {
    el: `Πόρτα με καπλαμά excimer laser, πάχος 2,3${NBSP}cm`,
    en: `Excimer laser veneered door, 2.3${NBSP}cm thick`,
  },
  "ANTA LACCATO EFFETTO PERLATO SP.2,2 CM": {
    el: `Λακαρισμένη πόρτα με εφέ περλέ, πάχος 2,2${NBSP}cm`,
    en: `Pearl-effect lacquered door, 2.2${NBSP}cm thick`,
  },
  "ANTA LACCATO EFFETTO METALLO SP.2,2 CM": {
    el: `Λακαρισμένη πόρτα με εφέ μετάλλου, πάχος 2,2${NBSP}cm`,
    en: `Metal-effect lacquered door, 2.2${NBSP}cm thick`,
  },
  "ANTA LAMINATO SP.2,2 CM": { el: `Πόρτα από laminate, πάχος 2,2${NBSP}cm`, en: `Laminate door, 2.2${NBSP}cm thick` },
  "ANTA LAMINATO STRIPS SP.2,2 CM": { el: `Πόρτα από laminate strips, πάχος 2,2${NBSP}cm`, en: `Laminate strips door, 2.2${NBSP}cm thick` },
  "ANTA VETRO CON SUPPORTO IN ALLUMINIO SP.2,2 CM": {
    el: `Γυάλινη πόρτα με υποστήριξη αλουμινίου, πάχος 2,2${NBSP}cm`,
    en: `Glass door with aluminium support, 2.2${NBSP}cm thick`,
  },
  "ANTA DECORATIVO SP.2,2 CM": { el: `Διακοσμητική πόρτα, πάχος 2,2${NBSP}cm`, en: `Decorative door, 2.2${NBSP}cm thick` },
  "ANTA FENIX NTM SP.2,2 CM": { el: `Πόρτα Fenix NTM, πάχος 2,2${NBSP}cm`, en: `Fenix NTM door, 2.2${NBSP}cm thick` },
  "ANTA OLEOMALTA SP.2,2 CM": { el: `Πόρτα Oleomalta, πάχος 2,2${NBSP}cm`, en: `Oleomalta door, 2.2${NBSP}cm thick` },
};

/** The fourth must-have, the one Greek title the Greek page prints in English. */
export const MUST_HAVE_TAIL: Table = { exact: { "4. Frame door - Iron Grey Ash": "4. Πόρτα με πλαίσιο - Iron Grey Ash" } };

/** The four door descriptions of the page's "must-haves", without the catalogue page note. */
export const DOOR_DESCRIPTIONS: Table = {
  exact: {
    "Frame door - Pecan Ash. Natural Aesthetics. Door (23 mm thick): slim Ash wood frame and central panel veneered in the same wood finish. The hue of this stained wood envelops the kitchen in charm: the presence of the half flame grain allows the warmth of the wood finish and the textured appeal of the composition to be appreciated fully.":
      "Πόρτα με πλαίσιο - Pecan Ash. Φυσική αισθητική. Πόρτα (πάχους 23 mm): λεπτό πλαίσιο από ξύλο φράξου και κεντρικό πάνελ με καπλαμά στο ίδιο φινίρισμα ξύλου. Η απόχρωση αυτού του βαμμένου ξύλου τυλίγει την κουζίνα με γοητεία: η παρουσία των νερών μισής φλόγας επιτρέπει να εκτιμηθούν πλήρως η ζεστασιά του φινιρίσματος και η απτική γοητεία της σύνθεσης.",
    "Frame door - Satin finish Ribbed glass. Nature and Architecture. Door (23 mm thick): slim solid Ash wood frame and Satin finish Ribbed glass. The combination of such unexpected materials creates an absolutely surprising, yet familiar, home environment: the semi-transparency and luminosity of glass blend with the warmth of wood.":
      "Πόρτα με πλαίσιο - Ριγέ σατινέ γυαλί. Φύση και αρχιτεκτονική. Πόρτα (πάχους 23 mm): λεπτό πλαίσιο από μασίφ ξύλο φράξου και ριγέ γυαλί με σατινέ φινίρισμα. Ο συνδυασμός τόσο απροσδόκητων υλικών δημιουργεί ένα απολύτως εκπληκτικό και ταυτόχρονα οικείο περιβάλλον στο σπίτι: η ημιδιαφάνεια και η φωτεινότητα του γυαλιού αναμειγνύονται με τη ζεστασιά του ξύλου.",
    "Frame door - Rice Ash. Contemporary brightness. Door (23 mm thick): slim Ash wood frame and central panel veneered in the same wood finish. Striking the perfect balance between tradition and sophisticated contemporary style: this wood tone defines welcoming, sun-kissed spaces, perfectly in keeping with the simplicity of the shapes.":
      "Πόρτα με πλαίσιο - Rice Ash. Σύγχρονη φωτεινότητα. Πόρτα (πάχους 23 mm): λεπτό πλαίσιο από ξύλο φράξου και κεντρικό πάνελ με καπλαμά στο ίδιο φινίρισμα ξύλου. Βρίσκει την τέλεια ισορροπία ανάμεσα στην παράδοση και το εκλεπτυσμένο σύγχρονο στυλ: αυτή η απόχρωση ξύλου χαρακτηρίζει φιλόξενους χώρους λουσμένους στον ήλιο, απόλυτα σύμφωνους με την απλότητα των σχημάτων.",
    "Frame door - Iron Grey Ash. Sophisticated aesthetics. Door (23 mm thick): slim Ash wood frame and central panel veneered in the same wood finish. A style with a powerful impact: the dark hue of the wood enhances the masculine allure of this design, creating a decidedly sophisticated environment.":
      "Πόρτα με πλαίσιο - Iron Grey Ash. Εκλεπτυσμένη αισθητική. Πόρτα (πάχους 23 mm): λεπτό πλαίσιο από ξύλο φράξου και κεντρικό πάνελ με καπλαμά στο ίδιο φινίρισμα ξύλου. Ένα στυλ με ισχυρή εντύπωση: η σκούρα απόχρωση του ξύλου τονίζει την αρρενωπή γοητεία αυτού του σχεδίου, δημιουργώντας ένα αποφασιστικά εκλεπτυσμένο περιβάλλον.",
  },
};

/** The introduction's second paragraph, printed in English only. */
export const INTRO_SECOND_PARAGRAPH: Table = {
  exact: {
    "The culmination of this journey is the bespoke environment of the Poetica model, a veritable feast for the eyes. It rewrites tradition, opening us to enchantment.":
      "Κορύφωση αυτού του ταξιδιού είναι το εξατομικευμένο περιβάλλον του μοντέλου Poetica, μια πραγματική απόλαυση για τα μάτια. Ξαναγράφει την παράδοση και μας ανοίγει στη μαγεία.",
  },
};
