// Arguments for each of the 37 templates, in each language, built from the demo dataset the way the component previews
// (design-system/vendor/components/*/preview.html) and the proof pages call the templates, with their stress cases:
// long Greek names, missing images, isolated and context images, unknown and unavailable options. Steps 1.7 and 1.9
// render their React ports with the same data and compare the markup.
import { brandName, categoryLabel, localize } from "./demo-props.ts";
import { afoiDeli, demo, type Lang, type TemplateName } from "./harness.ts";
import { systemWord } from "./register.ts";

export interface TemplateCall {
  /** What the call shows, in the words of the preview it comes from. */
  readonly label: string;
  /** The template's arguments, in its order. */
  readonly args: readonly unknown[];
}

export type TemplateFixture = (lang: Lang) => readonly TemplateCall[];

interface MaterialImages {
  readonly src: string;
  readonly swatch: string;
}

/** A value of the demo dataset that a fixture or a test needs; throws, naming it, when the dataset lacks it. */
export function required<T>(value: T | null | undefined, what: string): T {
  if (value == null) throw new Error(`The demo dataset has no ${what}, which the parity tests use`);
  return value;
}

/** The record of a demo list with this id; throws when the list has none. */
export function byId<T extends { readonly id: string }>(list: readonly T[], id: string, what: string): T {
  return required(
    list.find((item) => item.id === id),
    `${what} ${id}`,
  );
}

const pierreVive = byId(demo.collections, "pierre-vive", "collection");
const sensiTerre = byId(demo.collections, "sensiterre", "collection");
const kore = byId(demo.collections, "kore", "collection");
const giant = byId(demo.collections, "giant", "collection");
const highline = byId(demo.models, "highline", "model");
const backwall = byId(demo.models, "backwall", "model");
const flow = byId(demo.models, "flow", "model");
const tiles = byId(demo.categories, "tiles", "category");
const kitchen = demo.kitchen;

const pvHero = required(pierreVive.media.hero, "pierre-vive media.hero");
const pvEditorialImage = required(pierreVive.media.editorial, "pierre-vive media.editorial");
const pvEditorial = required(pierreVive.editorial, "pierre-vive editorial");
const pvTechnical = required(pierreVive.technical, "pierre-vive technical");
const pvDownloads = required(pierreVive.downloads, "pierre-vive downloads");
const pvDecors = required(pierreVive.decors, "pierre-vive decors");
const pvMaterial: Readonly<Record<string, Readonly<Record<string, MaterialImages>> | undefined>> = required(
  pierreVive.material,
  "pierre-vive material",
);
const korePool = required(kore.media.pool, "kore media.pool");
const hlGallery = required(highline.gallery, "highline gallery");
const hlFinishes = required(highline.finishes, "highline finishes");
const hlKeyFacts = required(highline.keyFacts, "highline keyFacts");
const hlScope = required(highline.scope, "highline scope");
const hlDownloads = required(highline.downloads, "highline downloads");
const drawing = kitchen.media.drawing;

/** Pierre Vive's close-up and swatch for one colour on one surface image. */
function material(colour: string, surface: string): MaterialImages {
  return required(pvMaterial[colour]?.[surface], `pierre-vive material ${colour} ${surface}`);
}

const loire = { id: "loire", name: "Loire", swatch: material("loire", "noble").swatch };

/** CollectionCard preview: a long Greek name, with Giant's eight swatches and images. */
const longGreekName = {
  ...sensiTerre,
  id: "long-demo",
  name: "Συλλογή με πολύ μεγάλο όνομα για έλεγχο αναδίπλωσης",
  summary: { el: "Δοκιμή μεγάλων ελληνικών τίτλων: η κάρτα αναδιπλώνει χωρίς να κόβει λέξεις.", en: "" },
  colours: giant.colours,
  media: giant.media,
};

/** ModelCard preview: a model shown by its gallery's first, context image. */
const highlineCard = { ...highline, image: hlGallery[0].src, media: "context", alt: hlGallery[0].alt };

/** ModelCard preview: a manufacturer's drawing, contained on stone and never cropped. */
const drawingCard = {
  id: "kover-drawing",
  kind: "model",
  name: "Kover Kitchen Outdoor",
  brand: "kronos",
  programme: null,
  type: { el: "Σχέδιο σύνθεσης: contain, χωρίς περικοπή", en: "" },
  image: drawing.src,
  media: "isolated",
  alt: drawing.alt,
};

/** ModelCard preview: no image and a long Greek name. */
const missingImageCard = {
  id: "x",
  kind: "model",
  name: "Επιτοίχιος νιπτήρας με ενσωματωμένη ποδιά",
  brand: "kronos",
  programme: "Δοκιμαστικό",
  type: { el: "Δοκιμή χωρίς εικόνα: η διάταξη δεν σπάει", en: "" },
  image: "",
};

/** SetScope preview: a faucet's structure as a labelled template, with no product facts. */
const faucetScope = {
  included: [{ el: "[Ορατό τμήμα: στόμιο και χειριστήριο]" }],
  separate: [
    { el: "[Εντοιχιζόμενο σώμα: απαιτείται, με δικό του κωδικό]" },
    { el: "[Βαλβίδα αποχέτευσης, εφόσον τη δηλώνει ο κατασκευαστής]" },
  ],
  shown: [{ el: "[Νιπτήρας και πάγκος της φωτογραφίας]" }],
};

/** The proof collection page's index (AfoiDeli.pages.collection). */
const pageIndex = (lang: Lang): readonly (readonly [string, string])[] => [
  ["#range", lang === "en" ? "Colours" : "Χρώματα"],
  ["#sizes", lang === "en" ? "Sizes" : "Μεγέθη"],
  ["#decors", lang === "en" ? "Decors" : "Διακοσμητικά"],
  ["#technical", lang === "en" ? "Technical" : "Τεχνικά"],
  ["#files", lang === "en" ? "Files" : "Αρχεία"],
];

/** The proof category page's tabs: All, then the tile sub-categories. */
const tileTabs = (lang: Lang): readonly { readonly id: string; readonly label: string }[] => [
  { id: "all", label: lang === "en" ? "All" : "Όλα" },
  ...tiles.subs.map((sub) => ({ id: sub.id, label: sub[lang] || sub.el })),
];

/** A decor's facts as the proof collection page writes them: a non-breaking space before each unit (CLAUDE.md). */
const decorFacts = (decor: (typeof pvDecors)[number], lang: Lang): readonly string[] => [
  `${decor.format} cm`,
  `${decor.thickness} mm`,
  lang === "en" ? "4 colours" : "4 χρώματα",
];

export const TEMPLATE_FIXTURES: Readonly<Record<TemplateName, TemplateFixture>> = {
  eyebrow: (lang) => [{ label: "editorial eyebrow", args: [localize(pvEditorial.eyebrow, lang)] }],

  saveButton: (lang) => [
    { label: "not saved", args: [{ id: "demo1", name: "Pierre Vive", brand: "Kronos" }, lang] },
    {
      label: "a model with its selection",
      args: [
        {
          id: highline.id,
          kind: "model",
          name: highline.name,
          brand: brandName(highline.brand),
          image: hlGallery[0].src,
          sel: localize(hlFinishes[0].name, lang),
        },
        lang,
      ],
    },
  ],

  media: (lang) => [
    {
      label: "context photograph, 3:2, loaded eagerly, positioned",
      args: [
        pvHero.src,
        localize(pvHero.alt, lang),
        { ratio: "ad-media--3x2", eager: true, pos: "50% 62%", emptyLabel: systemWord(lang, "imagePending") },
      ],
    },
    { label: "missing image", args: ["", "", { ratio: "ad-media--4x5", emptyLabel: systemWord(lang, "imagePending") }] },
    {
      label: "isolated drawing, contained",
      args: [drawing.src, localize(drawing.alt, lang), { ratio: "ad-media--1x1", contain: true, emptyLabel: systemWord(lang, "imagePending") }],
    },
  ],

  swatchStrip: (lang) => [
    { label: "eight textures: six shown and +2", args: [giant.colours, 6, lang] },
    { label: "four colours", args: [pierreVive.colours, 6, lang] },
  ],

  collectionCard: (lang) => [
    { label: "Pierre Vive", args: [pierreVive, { lang, eager: true }] },
    { label: "SensiTerre", args: [sensiTerre, { lang, eager: true }] },
    { label: "Kore", args: [kore, { lang, eager: true }] },
    { label: "hover: name underlined, image zoom", args: [giant, { lang, state: "is-hover", eager: true }] },
    { label: "keyboard focus, no swatches", args: [pierreVive, { lang, state: "is-focus", eager: true, swatches: false }] },
    { label: "missing image", args: [sensiTerre, { lang, noImage: true }] },
    { label: "long Greek name, eight swatches (+2)", args: [longGreekName, { lang, eager: true }] },
    {
      label: "in a filtered listing, with its facets, rank and address",
      args: [pierreVive, { lang, facets: afoiDeli.facetsFor(pierreVive), rank: 0, swatches: false, href: "/collections/pierre-vive" }],
    },
  ],

  modelCard: (lang) => [
    {
      label: "bathroom model in context",
      args: [highlineCard, { lang, facts: [localize(hlKeyFacts[1].value, lang), localize(hlKeyFacts[2].value, lang)] }],
    },
    { label: "a model with its finish note", args: [backwall, { lang, facts: [localize(backwall.finishNote, lang)] }] },
    { label: "Flow", args: [flow, { lang, facts: [localize(flow.finishNote, lang)] }] },
    { label: "a decor inside its collection", args: [pvDecors[0], { lang, facts: decorFacts(pvDecors[0], lang) }] },
    { label: "drawing or isolated product: contained on stone", args: [drawingCard, { lang, facts: ["1227 · 1200 · 1227 mm"] }] },
    { label: "hover", args: [pvDecors[2], { lang, state: "is-hover", facts: decorFacts(pvDecors[2], lang) }] },
    { label: "availability unknown: a neutral status line", args: [backwall, { lang, status: systemWord(lang, "onRequest") }] },
    { label: "missing image, long Greek name", args: [missingImageCard, { lang }] },
  ],

  swatch: (lang) => [
    { label: "default", args: [loire, { lang }] },
    { label: "hover", args: [loire, { lang, state: "is-hover" }] },
    { label: "focus", args: [loire, { lang, state: "is-focus" }] },
    { label: "selected", args: [loire, { lang, checked: true }] },
    { label: "small", args: [loire, { lang, size: "sm" }] },
    { label: "large", args: [loire, { lang, size: "lg" }] },
    {
      label: "confirmed unavailable, with the system's own note",
      args: [{ id: "trace", name: "Trace", swatch: material("loire", "trace").swatch, status: "unavailable" }, { lang }],
    },
    { label: "unknown: ask, don't guess", args: [hlFinishes[1], { lang }] },
    { label: "documented finish with its note, selected", args: [hlFinishes[0], { lang, checked: true }] },
  ],

  swatchGroup: (lang) => [
    {
      label: "Pierre Vive's colours on Noble, large, Orval selected",
      args: [
        pierreVive.colours.map((colour) => ({ id: colour.id, name: colour.name, swatch: material(colour.id, "noble").swatch })),
        { lang, size: "lg", checked: "orval" },
      ],
    },
    { label: "SensiTerre, Mattone selected", args: [sensiTerre.colours, { lang, checked: "mattone" }] },
    { label: "Giant: eight textures, the first six visible", args: [giant.colours, { lang, max: 6, checked: "nativa-aurum-vena" }] },
    { label: "a model's finishes, as the info panel groups them", args: [hlFinishes, { lang, checked: hlFinishes[0].id, name: "finish" }] },
  ],

  pageNav: (lang) => [{ label: "a collection page's index", args: [pageIndex(lang), lang] }],

  tabs: (lang) => [
    { label: "tile sub-categories, All current", args: [tileTabs(lang), "all", { label: lang === "en" ? "Tile types" : "Είδη πλακιδίων" }] },
    { label: "Stone look current", args: [tileTabs(lang), "stone", { label: lang === "en" ? "Tile types" : "Είδη πλακιδίων" }] },
    { label: "no label given: the system's default", args: [tileTabs(lang), "all"] },
  ],

  megaMenu: (lang) => [{ label: "the products panel", args: [lang, "mega-panel"] }],

  header: (lang) => [
    { label: "products current, two saved", args: [{ lang, active: "products", count: 2 }] },
    { label: "products panel expanded", args: [{ lang, active: "products", expanded: true, count: 2 }] },
    { label: "company current, nothing saved", args: [{ lang, active: "company" }] },
    { label: "with its drawers named", args: [{ lang, count: 1, drawerId: "nav-live", searchId: "search-live", listId: "list-live" }] },
  ],

  mobileNav: (lang) => [
    { label: "open, products expanded, inline", args: [{ lang, inline: true, open: true, productsOpen: true, id: "nav-open" }] },
    { label: "closed, inline", args: [{ lang, inline: true, id: "nav-closed" }] },
    { label: "open over the page", args: [{ lang, open: true, id: "nav-overlay" }] },
  ],

  searchPanel: (lang) => [
    { label: "a query typed without accents", args: [{ lang, query: lang === "en" ? "stone" : "πετρα" }] },
    { label: "a brand query", args: [{ lang, query: "kronos" }] },
    { label: "a query with no result", args: [{ lang, query: "Calacatta" }] },
    { label: "empty query, focused on opening", args: [{ lang, autofocus: true }] },
  ],

  searchDrawer: (lang) => [
    { label: "open, inline, with a query", args: [{ lang, id: "search-open", open: true, inline: true, query: "kronos" }] },
    { label: "closed", args: [{ lang, id: "search-closed" }] },
  ],

  filterBar: (lang) => [
    { label: "every facet of the demo listing", args: [{ lang, facets: afoiDeli.facetConfig(lang) }] },
    { label: "phone: the sheet open, inline", args: [{ lang, facets: afoiDeli.facetConfig(lang), inlineSheet: true, sheetOpen: true }] },
  ],

  filterSheet: (lang) => [
    { label: "open, inline", args: [{ lang, facets: afoiDeli.facetConfig(lang), inlineSheet: true, sheetOpen: true }, "sheet-open"] },
    { label: "closed", args: [{ lang, facets: afoiDeli.facetConfig(lang) }, "sheet-closed"] },
  ],

  formatRows: (lang) => [
    { label: "Loire on Noble: plain, Grip and 2.0 rows", args: [pierreVive, "loire", "noble", lang] },
    { label: "Orval on Ancienne Vintage, with Modulo sizes", args: [pierreVive, "orval", "ancienne-vintage", lang] },
    { label: "Brionne on Trace: one row", args: [pierreVive, "brionne", "trace", lang] },
  ],

  explorer: (lang) => [
    { label: "Loire on Noble", args: [pierreVive, { lang, colour: "loire", surface: "noble" }] },
    { label: "Morvan on Trace", args: [pierreVive, { lang, colour: "morvan", surface: "trace" }] },
  ],

  formatMatrix: (lang) => [{ label: "Pierre Vive: sizes by surface, thickness and Grip as badges", args: [pierreVive, { lang }] }],

  techTable: (lang) => [{ label: "Pierre Vive's performance table", args: [pvTechnical, { lang }] }],

  specs: (lang) => [
    { label: "a model's key facts", args: [hlKeyFacts, { lang }] },
    { label: "a composition's facts, compact", args: [kitchen.facts, { lang, compact: true }] },
  ],

  downloads: (lang) => [
    { label: "a collection: one hosted file, two on request", args: [pvDownloads, { lang }] },
    { label: "a model", args: [hlDownloads, { lang }] },
  ],

  shown: (lang) => [
    { label: "three products in the photograph", args: [required(pvHero.shown, "pierre-vive hero shown"), { lang }] },
    { label: "a kitchen composition", args: [kitchen.shown, { lang }] },
  ],

  gallery: (lang) => [{ label: "Dave Cabinet Highline, five images", args: [hlGallery, { lang }] }],

  scope: (lang) => [
    { label: "Dave Cabinet Highline", args: [hlScope, { lang }] },
    { label: "a faucet's structure: a labelled template", args: [faucetScope, { lang }] },
  ],

  infoPanel: (lang) => [{ label: "Dave Cabinet Highline", args: [highline, { lang }] }],

  editorial: (lang) => [
    {
      label: "image left, text bottom-aligned, with a link",
      args: [
        {
          lang,
          image: pvEditorialImage,
          eyebrow: pvEditorial.eyebrow,
          title: pvEditorial.title,
          body: pvEditorial.body,
          ratio: "ad-media--3x2",
          pos: "50% 60%",
          link: { el: "Δείτε το Loire στη συλλογή", en: "See Loire in the collection" },
        },
      ],
    },
    {
      label: "reverse, English copy only: material in use outdoors",
      args: [
        {
          lang,
          reverse: true,
          image: korePool,
          eyebrow: { en: "Kore outdoors" },
          title: { en: "Full-body brick at the water’s edge" },
          body: { en: "Kore is ideal for outdoor use, pools and wet areas. Its full-body structure makes corners, edges and bespoke pieces simple to make." },
          ratio: "ad-media--3x2",
          pos: "50% 55%",
        },
      ],
    },
  ],

  modulesSvg: (lang) => [{ label: "Kover Kitchen Outdoor, front view", args: [kitchen, lang] }],

  composition: (lang) => [{ label: "Kover Kitchen Outdoor", args: [kitchen, { lang }] }],

  enquiryForm: (lang) => [
    {
      label: "samples, two products attached, Kolonaki chosen",
      args: [{ lang, type: "samples", context: ["Pierre Vive Loire Noble 120×280", "Dave Cabinet Highline"], showroom: "kolonaki" }],
    },
    { label: "information, nothing attached, the default title", args: [{ lang, type: "info" }] },
    {
      label: "showroom visit, Peristeri chosen, titled",
      args: [{ lang, type: "showroom", showroom: "peristeri", context: ["Kover Kitchen Outdoor"], title: lang === "en" ? "Your request" : "Το αίτημά σας" }],
    },
  ],

  showroomCard: (lang) => demo.showrooms.map((showroom) => ({ label: showroom.id, args: [showroom, { lang }] })),

  footer: (lang) => [{ label: "the footer", args: [{ lang }] }],

  assist: (lang) => [{ label: "the assist block", args: [{ lang }] }],

  backlink: (lang) => [
    { label: "to the category, with the sub-category", args: [categoryLabel("tiles", lang), lang === "en" ? "Stone look" : "Όψη πέτρας"] },
    { label: "to the category only", args: [categoryLabel("furniture", lang)] },
  ],

  shortlistDrawer: (lang) => [
    { label: "open, inline", args: [{ lang, inline: true, open: true, id: "list-open" }] },
    { label: "closed", args: [{ lang, id: "list-closed" }] },
  ],

  toast: () => [{ label: "empty and hidden until a message arrives", args: [] }],
};

/** The arguments of the template's fixture with this label, in lang; throws unless exactly one fixture has it. */
export function fixtureArgs(template: TemplateName, lang: Lang, label: string): readonly unknown[] {
  const calls = TEMPLATE_FIXTURES[template](lang).filter((call) => call.label === label);
  if (calls.length !== 1) throw new Error(`${calls.length} ${template} fixtures are labelled "${label}", not one`);
  return calls[0].args;
}
