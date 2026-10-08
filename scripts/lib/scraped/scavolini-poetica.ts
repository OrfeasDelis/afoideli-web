// The wording and choices of the Scavolini Poetica import: the collection's introduction, facts and photographs, and what a
// composition (a numbered kitchen layout with its legend of finishes) shows. The Greek the supplier prints is read from the
// records; the English-only strings are translated in scavolini-poetica-text.ts (the user's choice, 2026-10-08). Left out on
// purpose, as the user decided: the "Scavolini No Problem" five-year warranty (a supplier claim the business has not
// confirmed), the price and custom-size statements (the records already hold none), the "to combine with" furniture lists
// and the generic material statements.
import { translate } from "./translate.ts";
import {
  DESCRIPTIONS,
  DOOR_DESCRIPTIONS,
  DOOR_GROUPS,
  DOWNLOAD_LABELS,
  FEATURES,
  INTRO_SECOND_PARAGRAPH,
  MUST_HAVE_TAIL,
  PASSTHROUGH_SPECS,
  ROLES,
  SPEC_VALUES,
  TYPES,
} from "./scavolini-poetica-text.ts";
import type { FactRow, L, ScrapedCollection, ScrapedFinish, SupplierCopy } from "./types.ts";

const SENTENCE_END = /(?<=[.;!?])\s+/;
const CATALOGUE_PAGE_NOTE = / \(catalogue page \d+\)$/;
const DOOR_DESCRIPTION_START = /^Frame door - /;
const MUST_HAVES_EN = /^Poetica must-haves: /;
const MUST_HAVES_EL = /^Τα κύρια σημεία του Poetica: /;
const FOURTH_MUST_HAVE = /4\. Frame door - [^;]+$/;
const COLOUR_CHART_NOTE = /^The colour chart has \d+ distinct names/;
// Notes of the collected record about statements that stay off the site: the five-year warranty (a supplier claim the
// business has not confirmed) and the price and custom-size statements.
const WITHHELD_NOTES = /^The page's warranty statement|^The page prints a statement about prices/;
const SECOND_PARAGRAPH =
  "The culmination of this journey is the bespoke environment of the Poetica model, a veritable feast for the eyes. It rewrites tradition, opening us to enchantment.";

const sentences = (paragraph: string): string[] => paragraph.split(SENTENCE_END).filter((part) => part !== "");

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Import: the Poetica collection record has no ${what}`);
  return value;
}

/** The introduction: the Greek page's first two sentences, the English page's first (its own sentence runs as long). */
function intro(collection: ScrapedCollection): L {
  const el = required(collection.printedIntroEl?.[1], "Greek introduction paragraph");
  const en = required(collection.printedIntro?.[1], "English introduction paragraph");
  return { el: sentences(el).slice(0, 2).join(" "), en: sentences(en)[0] ?? en };
}

/** The "must-haves" line: the Greek page's own line, its fourth title (printed in English) translated. */
function mustHaves(collection: ScrapedCollection): L {
  const el = required(collection.factsEl?.find((fact) => MUST_HAVES_EL.test(fact)), "Greek must-haves line");
  const en = required(collection.facts?.find((fact) => MUST_HAVES_EN.test(fact)), "English must-haves line");
  const tail = FOURTH_MUST_HAVE.exec(el);
  return { el: tail === null ? el : el.replace(FOURTH_MUST_HAVE, translate(MUST_HAVE_TAIL, tail[0], "fourth must-have")), en };
}

/** The four door descriptions, in the catalogue's English with their Greek, the catalogue page note dropped. */
function doorDescriptions(collection: ScrapedCollection): L[] {
  return (collection.facts ?? [])
    .filter((fact) => DOOR_DESCRIPTION_START.test(fact))
    .map((fact) => {
      const en = fact.replace(CATALOGUE_PAGE_NOTE, "");
      return { el: translate(DOOR_DESCRIPTIONS, en, "door description"), en };
    });
}

const facts = (_colours: readonly ScrapedFinish[], collection: ScrapedCollection): L[] => [mustHaves(collection), ...doorDescriptions(collection)];

const plural = (count: number, one: string, other: string): string => `${count} ${count === 1 ? one : other}`;

function compositionFacts(shown: readonly ScrapedFinish[]): FactRow[] {
  const groups = new Set(shown.map((finish) => finish.appliesTo));
  return [{ label: { el: "Τύποι πόρτας και σκελετού", en: "Door and structure types" }, value: String(groups.size) }];
}

/** The records' sentence about the chart's extra colours is replaced by what the site does with them. */
function compositionUnknown(carried: readonly string[], hidden: readonly ScrapedFinish[]): string[] {
  return [
    ...carried.filter((sentence) => !COLOUR_CHART_NOTE.test(sentence) && !WITHHELD_NOTES.test(sentence)),
    `The colour chart names ${plural(hidden.length, "colour", "colours")} that no catalogue swatch has (no SCAV code is printed for them, and the chart's own headings are internal codes); they are not shown.`,
  ];
}

const editorial = {
  title: { el: "Τι αντιπροσωπεύει η σειρά Poetica;", en: "Unveiling Poetica." },
  body: {
    el: `Είναι η επιλογή υλικών που αφηγούνται απτικές αισθήσεις και εκλεπτυσμένη υλικότητα. ${translate(INTRO_SECOND_PARAGRAPH, SECOND_PARAGRAPH, "introduction paragraph")}`,
    en: `It's the choice of materials that evoke both tactile sensations and sophisticated textures. ${SECOND_PARAGRAPH}`,
  },
  picture: {
    file: "images/fa052fd4-POETICA_pag_26-27.jpg",
    width: 1200,
    height: 800,
    position: "centre",
    alt: {
      el: "Δωμάτιο με ροζ τοίχους και τόξα· στο βάθος κουζίνα Poetica με ανοιχτόχρωμα ντουλάπια, γυάλινες πόρτες και μαρμάρινη επιφάνεια, μπροστά στρογγυλό τραπέζι με τέσσερις καρέκλες",
      en: "A room with pink walls and arches; behind it a Poetica kitchen with light cabinets, glass doors and a marble worktop, and in front a round table with four chairs",
    },
  },
} as const;

export const SCAVOLINI_POETICA: SupplierCopy = {
  brandSummary: {
    el: "Κουζίνες της Scavolini S.p.A., Montelabbate (PU), Ιταλία.",
    en: "Kitchens by Scavolini S.p.A., Montelabbate (PU), Italy.",
  },
  collection: {
    // The Greek page's tagline, "Poetica. Ζεστασιά και παράδοση.", as the record holds it.
    summary: { el: "Ζεστασιά και παράδοση.", en: "Tradition and warmth." },
    intro,
    facts,
    card: {
      file: "images/a355dcf0-POETICA_pag_7.jpg",
      width: 960,
      height: 1200,
      position: "centre",
      alt: {
        el: "Κουζίνα Poetica με νησίδα και ξύλινες πόρτες, ψηλά γκρι ντουλάπια και μεγάλα παράθυρα με φυτά σε ανοιχτό χώρο",
        en: "A Poetica kitchen with an island and wooden doors, tall grey cabinets and large windows with plants in an open room",
      },
    },
    hero: {
      file: "images/873a4caa-POETICA_pag_8-9.jpg",
      width: 1600,
      height: 800,
      position: "centre",
      alt: {
        el: "Poetica 1: σύνθεση με νησίδα, ξύλινες πόρτες με πλαίσιο Pecan Ash και πόρτες PET microdecor Space Black, σε ανοιχτό χώρο με μεγάλα παράθυρα και δέντρα",
        en: "Poetica 1: a composition with an island, Pecan Ash wooden frame doors and Space Black microdecor PET doors, in an open room with large windows and trees",
      },
    },
    editorial,
  },
  composition: {
    groups: DOOR_GROUPS,
    roles: ROLES,
    facts: compositionFacts,
    unknown: compositionUnknown,
    designerLabel: { el: "Σχεδιασμός", en: "Design" },
  },
  baseMaterials: {},
  types: TYPES,
  descriptions: DESCRIPTIONS,
  measuredSpecs: PASSTHROUGH_SPECS,
  specValues: SPEC_VALUES,
  features: FEATURES,
  downloadLabels: DOWNLOAD_LABELS,
  technicalSources: { exact: {} },
  technicalLabels: { exact: {} },
  componentRoles: { exact: {} },
};
