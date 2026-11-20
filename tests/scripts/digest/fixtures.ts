// Synthetic inputs of the digest step (scripts/lib/digest): a tile collection with colours × surfaces × codes and decors,
// a product family with finishes and products, and a minimal collection with one captioned photograph. Every value is
// invented for the tests; none is a supplier's.
import type { DigestInput } from "../../../scripts/lib/digest/digest.ts";
import { parseBrandSidecar, parseCollected, parseSiteSidecar } from "../../../scripts/lib/digest/schemas.ts";

export const NBSP = " ";

export const TAXONOMY = [
  { id: "tiles", subs: [{ id: "bricklane" }, { id: "stone" }] },
  { id: "taps", subs: [] },
] as const;

/** Each family's fields, as scraping/schemas/categories.json lists them (here: invented, a few per family). */
export const FAMILIES = {
  tiles: [{ key: "material", el: "Υλικό", en: "Material" }],
  taps: [
    { key: "mounting", el: "Τοποθέτηση", en: "Mounting" },
    { key: "flowRate", el: "Παροχή", en: "Flow rate" },
    { key: "dimensions", el: "Διαστάσεις", en: "Dimensions" },
  ],
} as const;

export const BRAND_SIDECAR = {
  slug: "brand-test",
  name: "Brand Test",
  legal: "Brand Test S.p.A.",
  website: "https://www.example.com",
  status: "review",
  summary: { el: "Πλακίδια της Brand Test S.p.A.", en: "Tiles by Brand Test S.p.A." },
  documents: { "Journal.pdf": "ONE/documents/Journal.pdf" },
  sources: [{ label: "Brand Test, Test Journal (2026), back cover", document: "Journal.pdf", page: "PDF page 12" }],
  unknown: ["The brand's history is not collected."],
};

const CAPTION_ALBA = 'FLOOR: TESSERA Alba 5x30 - 2"x12" / TESSERA Alba Rigata 5x30 - 2"x12""';

export const TILE_COLLECTED = {
  retrieved: "2026-11-15",
  robots: null,
  brand: { name: "Brand Test Ceramiche", site: "https://www.example.com", about: null, sourceUrl: "Journal.pdf#page=12" },
  collection: {
    name: "Tessera",
    category: "tiles",
    pageUrl: null,
    designer: null,
    year: null,
    intro: [{ lang: "en", text: "Tessera is a test.", sourceUrl: "Journal.pdf#page=3" }],
    features: [],
    colours: [
      { name: "Alba", codes: { Alba: "TS01", "Alba Rigata": "TS03" }, swatch: null, sourceUrl: "Journal.pdf#page=4" },
      { name: "Notte", codes: { Notte: "TS02", "Notte Rigata": "TS04" }, swatch: null, sourceUrl: "Journal.pdf#page=4" },
    ],
    surfaces: [
      { name: "natural finish", printed: "natural finish", description: "soft", sourceUrl: "Journal.pdf#page=3" },
      { name: "RIGATA", printed: "RIGATA", description: "ribbed", sourceUrl: "Journal.pdf#page=3" },
    ],
    sizes: [
      {
        size: "5x30 cm - 2”x12”",
        thickness: "8 mm",
        realSize: null,
        surfaces: ["natural finish", "RIGATA"],
        colours: ["Alba", "Notte"],
        codes: { Alba: "TS01", "Alba Rigata": "TS03", Notte: "TS02", "Notte Rigata": "TS04" },
        sourceUrl: "Journal.pdf#page=4",
      },
    ],
    decors: [
      { name: "Onda", size: "2,5x30 cm", thickness: null, realSize: null, surface: "glossy glaze", colours: ["Alba", "Notte", "Rosa"], codes: {}, image: null, sourceUrl: "Journal.pdf#page=4" },
      { name: "Riga", size: "2,5x30 cm", thickness: null, realSize: null, surface: "glossy glaze", colours: ["Alba", "Notte", "Rosa"], codes: {}, image: null, sourceUrl: "Journal.pdf#page=4" },
    ],
    technical: [],
    applications: [
      { text: "FLOOR (caption)", sourceUrl: "Journal.pdf#page=2" },
      { text: "WALL (caption)", sourceUrl: "Journal.pdf#page=5" },
      { text: "outdoor use (text)", sourceUrl: "Journal.pdf#page=3" },
    ],
    images: [
      { file: "images/t-p2-1.jpeg", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=2", kind: "ambient", caption: CAPTION_ALBA, width: 1600, height: 2400 },
      { file: "images/t-p5-1.jpeg", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=5", kind: "ambient", caption: 'WALL: TESSERA Notte 5x30 - 2"x12"', width: 3200, height: 2000 },
      { file: "images/t-p4-1.jpeg", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=4", kind: "swatch", caption: null, width: 225, height: 315 },
      { file: "images/t-p4-2.jpeg", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=4", kind: "swatch", caption: null, width: 225, height: 315 },
    ],
    documents: [{ file: "documents/Journal.pdf", url: null, title: "Test Journal (2026)", kind: "journal", pages: 12, textFile: null }],
  },
  products: [],
  notes: ["A note of the collector."],
};

export const TILE_SIDECAR = {
  slug: "brand-test-tessera",
  category: "tiles",
  sub: "bricklane",
  options: "colours",
  copy: {
    summary: { el: "Ολόσωμο γρες σε δύο χρώματα.", en: "Full-body stoneware in two colours." },
    intro: { el: "Το Tessera είναι δοκιμή, πάχους 8 mm. Ταιριάζει σε δάπεδα.", en: "Tessera is a test, 8 mm thick. It suits floors." },
    source: "Journal.pdf#page=3",
    greek: "translated",
  },
  facts: [{ el: "2 χρώματα", en: "2 colours" }],
  keyFacts: [],
  glossary: { "glossy glaze": "γυαλιστερό σμάλτο" },
  surfaces: [
    { name: "natural finish", id: "natural", label: "Natural finish", desc: { el: "Απαλή", en: "Soft" }, codeKey: "{colour}" },
    { name: "RIGATA", id: "rigata", desc: { el: "Ραβδωτή", en: "Ribbed" }, codeKey: "{colour} Rigata" },
  ],
  optionImages: [{ option: "Alba", image: "images/t-p4-1.jpeg", surfaces: ["natural finish", "RIGATA"], proof: "Placed under the names Alba and Alba Rigata." }],
  applications: [
    { from: "FLOOR (caption)", as: ["floor"] },
    { from: "WALL (caption)", as: ["wall"] },
    { from: "outdoor use (text)", as: ["outdoor"] },
  ],
  formatGroups: ["brick"],
  roles: { FLOOR: "floor", WALL: "wall" },
  media: {
    card: {
      file: "images/t-p2-1.jpeg",
      alt: { el: "Δάπεδο Tessera Alba", en: "Tessera Alba floor" },
      position: "50% 60%",
      fixes: [{ printed: '5x30 - 2"x12""', use: '5x30 - 2"x12"', note: "The doubled closing quote is a misprint." }],
    },
    hero: { file: "images/t-p5-1.jpeg", alt: { el: "Τοίχος Tessera Notte", en: "Tessera Notte wall" } },
  },
  downloads: [],
  enquiry: ["samples", "info"],
  unknown: ["No technical values are printed."],
  flags: [],
  notes: ["The natural finish has no name of its own."],
};

export const FAMILY_COLLECTED = {
  retrieved: "2026-11-15",
  robots: null,
  brand: { name: "Tap Test", site: "https://www.example.org", about: null, sourceUrl: "https://www.example.org/" },
  collection: {
    name: "Rivo",
    category: "taps",
    pageUrl: "https://www.example.org/rivo",
    designer: "Studio Test",
    year: null,
    intro: [],
    features: [],
    finishes: [
      { name: "Chrome", code: "CR", swatch: "images/swatch-chrome.png", sourceUrl: "https://www.example.org/rivo" },
      { name: "Matt Black", code: "NO", swatch: null, sourceUrl: "https://www.example.org/rivo" },
    ],
    images: [{ file: "images/rivo-scene.jpg", url: null, pageUrl: null, sourceUrl: "https://www.example.org/rivo", kind: "ambient", caption: null, width: 2000, height: 1000 }],
    documents: [{ file: "documents/rivo-catalogue.pdf", url: "https://www.example.org/rivo.pdf", title: "Catalogue", kind: "catalogue", pages: 20, textFile: null }],
  },
  products: [
    {
      name: "Rivo basin mixer",
      code: "RV 100",
      pageUrl: "https://www.example.org/rivo/rv100",
      type: "Basin mixer",
      description: "Single-lever basin mixer.",
      specs: [
        { label: "Flow rate", value: "5 l/min" },
        { label: null, value: "XX12" },
      ],
      finishes: [{ name: "Chrome", code: "RV 100 CR" }],
      images: [{ file: "images/rv100.jpg", url: null, pageUrl: null, kind: "product", caption: null, width: 1500, height: 1500 }],
      documents: [{ file: "documents/rv100-sheet.pdf", url: null, title: "Data sheet", kind: "technical", pages: 1, textFile: null }],
    },
    {
      name: "Rivo spout",
      code: null,
      pageUrl: "https://www.example.org/rivo/spout",
      type: "Spout",
      description: null,
      specs: [],
      finishes: [],
      images: [],
      documents: [],
    },
  ],
  notes: [],
};

export const FAMILY_SIDECAR = {
  slug: "tap-test-rivo",
  category: "taps",
  sub: null,
  options: "finishes",
  copy: {
    summary: { el: "Μπαταρίες νιπτήρα.", en: "Basin mixers." },
    intro: { el: "Μπαταρίες και στόμια νιπτήρα.", en: "Basin mixers and spouts." },
    source: "https://www.example.org/rivo",
    greek: "translated",
  },
  glossary: {
    "Basin mixer": "Μπαταρία νιπτήρα",
    Spout: "Στόμιο",
    "Single-lever basin mixer.": "Μπαταρία νιπτήρα μονής λαβής.",
    "Data sheet": "Τεχνικό φύλλο",
  },
  optionImages: [{ option: "Chrome", image: "images/swatch-chrome.png", proof: "The finish list prints «Chrome» under this swatch." }],
  applications: [],
  roles: {},
  media: {
    card: { file: "images/rivo-scene.jpg", alt: { el: "Μπαταρία Rivo", en: "Rivo mixer" } },
    hero: { file: "images/rivo-scene.jpg", alt: { el: "Μπαταρία Rivo", en: "Rivo mixer" } },
  },
  downloads: [{ document: "documents/rivo-catalogue.pdf", label: { el: "Κατάλογος", en: "Catalogue" } }],
  products: { imageMode: "isolated", specs: { "Flow rate": { key: "flowRate" } } },
  enquiry: ["info", "showroom"],
};

export const FAMILY_BRAND_SIDECAR = {
  slug: "tap-test",
  name: "Tap Test",
  website: "https://www.example.org",
  status: "review",
  summary: { el: "Μπαταρίες της Tap Test.", en: "Taps by Tap Test." },
  sources: [{ label: "Tap Test, website", url: "https://www.example.org" }],
};

export const MINIMAL_COLLECTED = {
  retrieved: "2026-11-15",
  robots: null,
  brand: { name: "Brand Test Ceramiche", site: "https://www.example.com", about: null, sourceUrl: "Journal.pdf#page=12" },
  collection: {
    name: "Rotta",
    category: "tiles",
    pageUrl: null,
    designer: null,
    year: null,
    intro: [],
    features: [],
    colours: [],
    surfaces: [],
    sizes: [],
    decors: [],
    technical: [],
    applications: [{ text: "FLOOR: ROTTA Pietra", sourceUrl: "Journal.pdf#page=10" }],
    images: [{ file: "images/r-p10-1.jpeg", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=10", kind: "ambient", caption: "FLOOR: ROTTA Pietra", width: 1200, height: 800 }],
    documents: [{ file: "documents/Journal.pdf", url: null, title: "Test Journal (2026)", kind: "journal", pages: 12, textFile: null }],
  },
  products: [],
  notes: [],
};

export const MINIMAL_SIDECAR = {
  slug: "brand-test-rotta",
  category: "tiles",
  sub: null,
  copy: {
    summary: { el: "Χειροποίητες ακμές.", en: "Handcrafted edges." },
    intro: { el: "Οι ακμές δουλεύονται με το χέρι.", en: "The edges are worked by hand." },
    source: "Journal.pdf#page=10",
    greek: "translated",
  },
  applications: [{ from: "FLOOR: ROTTA Pietra", as: ["floor"] }],
  roles: { FLOOR: "floor" },
  media: {
    card: { file: "images/r-p10-1.jpeg", alt: { el: "Δάπεδο ROTTA Pietra", en: "ROTTA Pietra floor" } },
    hero: { file: "images/r-p10-1.jpeg", alt: { el: "Δάπεδο ROTTA Pietra", en: "ROTTA Pietra floor" } },
  },
  enquiry: ["info"],
  unknown: ["No sizes are printed."],
};

/** A digest input from plain fixture objects, each parsed at the boundary as the script parses its files. */
export function input(
  collected: unknown,
  site: unknown,
  brand: unknown = BRAND_SIDECAR,
  folder = "scraping/BRAND-TEST/TESSERA",
  documentTexts: Readonly<Record<string, string>> = {},
): DigestInput {
  return {
    folder,
    brandFolder: folder.split("/").slice(0, -1).join("/"),
    collected: parseCollected(collected, `${folder}/data/collected.json`),
    site: parseSiteSidecar(site, `${folder}/data/site.json`),
    brand: parseBrandSidecar(brand, `${folder.split("/").slice(0, -1).join("/")}/brand.json`),
    taxonomy: TAXONOMY,
    families: FAMILIES,
    documentTexts,
  };
}

/** A deep copy of a fixture with one change, so that a test never alters the shared object. */
export function edited<T>(value: T, change: (copy: T) => void): T {
  const copy = structuredClone(value);
  change(copy);
  return copy;
}
