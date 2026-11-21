// The Greek wording of the Fantini Nostromo import. Fantini prints English (and Italian) only; the user chose to translate it,
// as was done for Zucchetti Octo X. Each Greek string follows its printed English one: nothing is added, no fact is made
// stronger, and names, codes and finish names stay as Fantini writes them. A printed string that is not in a table here
// stops the import (translate.ts), so a new article cannot slip in with a guessed word.
import { NBSP, translate } from "./translate.ts";
import type { L, ScrapedFinish, SupplierCopy, Table } from "./types.ts";

const TYPES: Table = {
  exact: {
    "Washbasin spout": "Στόμιο νιπτήρα",
    "Single-hole washbasin mixer": "Μπαταρία νιπτήρα μίας οπής",
    "Single-hole high washbasin mixer": "Ψηλή μπαταρία νιπτήρα μίας οπής",
    "Single-hole electronic washbasin mixer": "Ηλεκτρονική μπαταρία νιπτήρα μίας οπής",
    "Single-hole washbasin mixer with extended spout": "Μπαταρία νιπτήρα μίας οπής με επιμηκυμένο στόμιο",
    "Wall-mount washbasin spout": "Επίτοιχο στόμιο νιπτήρα",
    "Wall-mount washbasin mixer": "Επίτοιχη μπαταρία νιπτήρα",
    "Floor-mount washbasin spout": "Στόμιο νιπτήρα δαπέδου",
    "Floor-mount washbasin mixer": "Μπαταρία νιπτήρα δαπέδου",
    "Ceiling-mount washbasin spout": "Στόμιο νιπτήρα οροφής",
    // The catalogue's description writes the same article's type with "mounted".
    "Ceiling-mounted washbasin spout": "Στόμιο νιπτήρα οροφής",
    "Built-in shower mixer": "Εντοιχιζόμενη μπαταρία ντους",
    "Deck mounted mixer": "Επιτραπέζια μπαταρία",
    "Electronic wall-mounted basin mixer": "Ηλεκτρονική επίτοιχη μπαταρία νιπτήρα",
    "Electronic wall-mounted washbasin spout": "Ηλεκτρονικό επίτοιχο στόμιο νιπτήρα",
    "2-hole washbasin mixer": "Μπαταρία νιπτήρα δύο οπών",
  },
};

/** The catalogue's description: the type, then the spout projection or length it prints, or the type alone. */
const DESCRIPTIONS: Table = {
  exact: {},
  patterns: [
    [/^(.+?), spout projection (.+)\.$/, (m) => `${translate(TYPES, m[1] ?? "", "type in a description")}, προβολή στομίου ${m[2]}.`],
    [/^(.+?), spout length: (.+)\.$/, (m) => `${translate(TYPES, m[1] ?? "", "type in a description")}, μήκος στομίου: ${m[2]}.`],
    [/^([^,]+)\.$/, (m) => `${translate(TYPES, m[1] ?? "", "type in a description")}.`],
  ],
};

const SPEC_VALUES: Readonly<Record<string, Table>> = {
  mounting: { exact: { "Deck-mount": "Επιτραπέζια", "Wall-mount": "Επίτοιχη", "Floor-mount": "Δαπέδου" } },
  holes: { exact: { "Single-hole": "Μίας οπής", "2-hole": "Δύο οπών" } },
  handle: {
    exact: {
      handle: "Χειρολαβή",
      "CYLINDRICAL handle": "Κυλινδρική χειρολαβή",
      "CYLINDRICAL handle with LEVER": "Κυλινδρική χειρολαβή με μοχλό",
      "long lever handle": "Μακριά χειρολαβή μοχλού",
      "handles: CYLINDRICAL and LEVER": "Χειρολαβές: κυλινδρική και μοχλού",
    },
  },
  cartridge: { exact: { "Traditional cartridge": "Παραδοσιακό φυσίγγιο", "Progressive cartridge": "Προοδευτικό φυσίγγιο" } },
  flowRestrictor: { exact: {}, patterns: [[/^(\d+) l\/min at (\d+) bar$/, (m) => `${m[1]} l/min στα ${m[2]} bar`]] },
  waste: {
    exact: {
      "WITH WASTE": "Με βαλβίδα εκκένωσης",
      "WITHOUT WASTE": "Χωρίς βαλβίδα εκκένωσης",
      "WITH pop-up WASTE": "Με βαλβίδα εκκένωσης pop-up",
    },
  },
  supply: { exact: { "flexible supply lines": "Εύκαμπτες σωληνώσεις παροχής" } },
  material: { exact: { BRASS: "Ορείχαλκος" } },
  connections: { exact: { "1/2'' inlet": "Είσοδος 1/2''", "1/2'' inlets": "Είσοδοι 1/2''" } },
};

/** The printed notes of an article. "h." is the supplier's abbreviation of height, "art." of article. */
const FEATURES: Table = {
  exact: {
    "Integrated aerator": "Ενσωματωμένο αερατέρ",
    "turning spout": "Περιστρεφόμενο στόμιο",
    "equipped with alcaline battery (4x1,5 type AA)": "Με αλκαλική μπαταρία (4x1,5 τύπου AA)",
    "can also be powered by art. 8304 or 8303": "Μπορεί να τροφοδοτηθεί και από τα κωδ. 8304 ή 8303",
    "Progressive cartridge": "Προοδευτικό φυσίγγιο",
    "with plate": "Με πλάκα",
    "with rosaces": "Με ροζέτες",
    "WITH pop-up WASTE": "Με βαλβίδα εκκένωσης pop-up",
    "WITHOUT WASTE": "Χωρίς βαλβίδα εκκένωσης",
    "1/2'' inlet": "Είσοδος 1/2''",
    "no. 1 1/2'' outlet": "1 έξοδος 1/2''",
    soundproof: "Ηχομονωτικό",
    "integrated laser sensor": "Ενσωματωμένος αισθητήρας λέιζερ",
    "Integrated sensor": "Ενσωματωμένος αισθητήρας",
    "power supply required, must be used with art. 8304 or art. 8303": "Απαιτείται τροφοδοσία ρεύματος, να χρησιμοποιείται με τα κωδ. 8304 ή 8303",
    "Design 967arch": "Σχεδιασμός 967arch",
    "driving lever": "Μοχλός χειρισμού",
    "water temperature controlled by a thermostat (not included)": "Η θερμοκρασία του νερού ελέγχεται από θερμοστάτη (δεν περιλαμβάνεται)",
    "water temperature and flow rate controlled by a thermostat": "Η θερμοκρασία και η παροχή του νερού ελέγχονται από θερμοστάτη",
  },
  patterns: [
    [/^h\. ([\d,]+ cm)$/, (m) => `Ύψος ${m[1]}`],
    [/^spout length: ([\d,]+ cm)$/, (m) => `Μήκος στομίου: ${m[1]}`],
    [/^([A-Z0-9+]+) - (h\. )?([\d,]+ cm)$/, (m) => `${m[1]} - ${m[2] === undefined ? "" : "ύψος "}${m[3]}`],
  ],
};

const DOWNLOAD_LABELS: Table = {
  exact: {
    Catalogue: "Κατάλογος",
    "Technical manual": "Τεχνικό εγχειρίδιο",
    "Technical design": "Τεχνικό σχέδιο",
    "Product details": "Στοιχεία προϊόντος",
    "Assembly instructions - External piece": "Οδηγίες συναρμολόγησης - Εξωτερικό τμήμα",
    "Assembly instructions - Built-in piece": "Οδηγίες συναρμολόγησης - Εντοιχιζόμενο τμήμα",
    "Item spare parts sheet": "Φύλλο ανταλλακτικών του είδους",
    "CAD 2d": "CAD 2D",
    "CAD 3d": "CAD 3D",
  },
};

const TECHNICAL_SOURCES: Table = {
  exact: {},
  patterns: [
    [
      /^Fantini product details sheet (.+): pressure \(bar\) in the header, flow rate \(l\/min\) in the row$/,
      (m) => `Φύλλο στοιχείων προϊόντος Fantini ${m[1]}: η πίεση (bar) στην επικεφαλίδα, η παροχή (l/min) στη γραμμή`,
    ],
  ],
};

const BASE_MATERIALS: Readonly<Record<string, L>> = {
  BRASS: { el: "Ορείχαλκος", en: "Brass" },
  "STAINLESS STEEL AISI 316/316 L": { el: "Ανοξείδωτο ατσάλι AISI 316/316 L", en: "Stainless steel AISI 316/316 L" },
};

/** The collection's facts: the two the series page prints about every article, and the finish count read from the records. */
function collectionFacts(colours: readonly ScrapedFinish[]): L[] {
  const brass = colours.filter((finish) => finish.baseMaterial === "BRASS").length;
  const steel = colours.filter((finish) => finish.baseMaterial === "STAINLESS STEEL AISI 316/316 L").length;
  if (brass + steel !== colours.length) throw new Error("Import: a Nostromo finish has a base material the fact about finishes does not name");
  return [
    {
      el: `Όλες οι μπαταρίες νιπτήρα και μπιντέ διαθέτουν περιοριστές παροχής 5${NBSP}l/min`,
      en: `All washbasin and bidet mixers are fitted with 5${NBSP}l/min flow restrictors`,
    },
    { el: "Το Nostromo παρέχεται στάνταρ με χειρολαβή", en: "Nostromo is supplied as standard with handle" },
    {
      el: `${colours.length} φινιρίσματα: ${brass} σε ορείχαλκο και ${steel} σε ανοξείδωτο ατσάλι AISI 316/316 L`,
      en: `${colours.length} finishes: ${brass} in brass and ${steel} in AISI 316/316 L stainless steel`,
    },
  ];
}

export const FANTINI_NOSTROMO: SupplierCopy = {
  brandSummary: {
    el: "Μπαταρίες της Fratelli Fantini Spa, Pella (Novara), Ιταλία.",
    en: "Taps by Fratelli Fantini Spa, Pella (Novara), Italy.",
  },
  collection: {
    summary: {
      el: "Μπαταρίες και στόμια νιπτήρα από ορείχαλκο ή ανοξείδωτο ατσάλι AISI 316/316 L.",
      en: "Washbasin mixers and spouts in brass or AISI 316/316 L stainless steel.",
    },
    // The series page's first sentence, as printed.
    intro: {
      el: "Η μπαταρία Nostromo εκπλήσσει με την τυπική της αυστηρότητα, που επιτυγχάνεται με μια προσέγγιση σχεδιασμού βασισμένη στην αφαίρεση, ώστε να φτάσει στην ουσία της λειτουργίας.",
      en: "The Nostromo mixer surprises with its formal rigour, achieved by means of a design approach based on subtraction in order to arrive at the essence of function.",
    },
    facts: collectionFacts,
    card: {
      file: "images/series/concept-01-25297-FTI-INT-Nostromo-N16-03-de-v_result-aspect-ratio-3-2.jpg",
      width: 1200,
      height: 1000,
      position: "centre",
      alt: {
        el: "Μπαταρία νιπτήρα Nostromo σε σκούρο φινίρισμα, πάνω σε πάγκο με ενσωματωμένο νιπτήρα, με ένα μπουκάλι και βιβλία στο βάθος",
        en: "Nostromo washbasin mixer in a dark finish on a counter with an integrated basin, with a bottle and books behind",
      },
    },
    hero: {
      file: "images/series/concept-00-24299-FTI-CGS-NOSTROMO-N1-01-co-o_result.jpg",
      // Round 17 (A-15): cut at 2400×1200 from the 2560×1600 photograph, the same centred crop as the earlier 1200×600.
      width: 2400,
      height: 1200,
      position: "centre",
      alt: {
        el: "Μπάνιο με τοίχους σε χρώμα τερακότα: ντους Nostromo στα αριστερά και δύο μπαταρίες νιπτήρα Nostromo πάνω σε διπλό νιπτήρα",
        en: "Bathroom with terracotta-coloured walls: a Nostromo shower on the left and two Nostromo washbasin mixers on a double washbasin",
      },
    },
  },
  baseMaterials: BASE_MATERIALS,
  types: TYPES,
  descriptions: DESCRIPTIONS,
  measuredSpecs: ["spoutProjection", "spoutHeight", "hoseLength"],
  specValues: SPEC_VALUES,
  features: FEATURES,
  downloadLabels: DOWNLOAD_LABELS,
  technicalSources: TECHNICAL_SOURCES,
  technicalLabels: { exact: { "Flow rate (l/min) at pressure (bar)": "Παροχή (l/min) ανά πίεση (bar)" } },
  componentRoles: { exact: { "External piece": "Εξωτερικό τμήμα", "Built-in piece": "Εντοιχιζόμενο τμήμα" } },
};
