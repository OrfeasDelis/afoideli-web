// The digest step's three inputs, validated at the boundary (scraping/README.md, "From collected.json to a site record"):
//   data/collected.json  what the collector read, as printed (scraping/schemas/FIELDS.md); only the fields the digest reads
//                        are checked, the rest pass through untouched
//   data/site.json       the hand-written sidecar: only what the facts cannot give (slug, place, copy, images, glossary)
//   <BRAND>/brand.json   the brand's own values, once per brand folder
// A value of the wrong form stops the digest with "<file>: <field>: <problem>", every problem on its own line.
import { z } from "zod";
import { APPLICATIONS, ENQUIRY_TYPES, FORMAT_GROUPS, IMAGE_MODES, PRODUCT_USES, SLUG_PATTERN, STATUSES } from "../../../lib/content/constants.ts";
import { HttpUrl, NonEmpty } from "../../../lib/content/schemas/shared.ts";

export class DigestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DigestError";
  }
}

/** A zod path as one field name: collection.sizes[0].codes. */
export function fieldPath(path: readonly PropertyKey[]): string {
  return path.reduce<string>((text, key) => (typeof key === "number" ? `${text}[${key}]` : text === "" ? String(key) : `${text}.${String(key)}`), "");
}

/** Stops the digest, naming the file and the field. */
export function refuse(file: string, field: string, message: string): never {
  throw new DigestError(`${file}: ${field}: ${message}`);
}

function parseWith<T>(schema: z.ZodType<T>, data: unknown, file: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw new DigestError(result.error.issues.map((issue) => `${file}: ${fieldPath(issue.path) || "(top level)"}: ${issue.message}`).join("\n"));
}

// ---------------------------------------------------------------- collected.json

const Reference = z.string().nullable().optional();
const Maybe = z.string().nullable().optional();
const Codes = z.record(z.string(), z.string());
const Pixels = z.number().int().positive().nullable().optional();

/** A printed paragraph or statement, with its language when the collector names it (features often come without). */
const PrintedText = z.looseObject({ lang: z.string().nullable().optional(), text: z.string(), sourceUrl: Reference });
const CollectedImage = z.looseObject({ file: NonEmpty, kind: Maybe, caption: Maybe, width: Pixels, height: Pixels, sourceUrl: Reference, url: Maybe });
const CollectedDocument = z.looseObject({
  file: Maybe,
  url: Maybe,
  title: NonEmpty,
  kind: Maybe,
  /**
   * The day its file was downloaded and read, when that is not its page's (a file fetched after the pages were read):
   * every source written for the document takes it before its product's and the collection's day.
   */
  retrieved: z.iso.date({ error: "must be a date written YYYY-MM-DD" }).optional(),
});
const CollectedOption = z.looseObject({ name: NonEmpty, code: Maybe, codes: Codes.optional(), swatch: Maybe, sourceUrl: Reference });
const CollectedSurface = z.looseObject({ name: NonEmpty, description: Maybe, swatch: Maybe, sourceUrl: Reference });
const CollectedSize = z.looseObject({
  /** The row's own name, where the maker names its formats («SUPERDOGHE 260»): shown before the row's size, as no legend badge. */
  name: Maybe,
  size: NonEmpty,
  thickness: z.string().nullable(),
  realSize: Maybe,
  surfaces: z.array(NonEmpty).default([]),
  colours: z.array(NonEmpty).default([]),
  codes: Codes.default({}),
  sourceUrl: Reference,
});
const CollectedDecor = z.looseObject({
  name: NonEmpty,
  size: z.string().nullable(),
  thickness: Maybe,
  realSize: Maybe,
  surface: Maybe,
  colours: z.array(NonEmpty).default([]),
  codes: Codes.default({}),
  code: Maybe,
  image: Maybe,
  sourceUrl: Reference,
});
/** A row of a technical table as printed: its label (null when the table prints none), its norm, and its values under keys the sidecar names. */
const CollectedTechnicalRow = z.looseObject({ label: z.string().nullable().default(null), norm: z.string().nullable().default(null), sourceUrl: Reference });
/** An application as the collector wrote it: a text with its source, or the printed words alone. */
const CollectedApplication = z.union([
  NonEmpty.transform((text) => ({ text, sourceUrl: null })),
  z.looseObject({ text: NonEmpty, sourceUrl: Reference }),
]);
/**
 * A colour chart the maker prints as a picture (as Zebis's «Χρωματολόγιο»): its file, one of the collection's images, and
 * what was read from the picture, as printed: its headings, line by line, and the codes it prints.
 */
const CollectedChart = z.looseObject({
  name: NonEmpty,
  file: NonEmpty,
  readFromPicture: z.looseObject({ headings: z.array(NonEmpty).min(1), codes: z.array(NonEmpty).min(1) }),
});
const CollectedProduct = z.looseObject({
  name: NonEmpty,
  code: Maybe,
  pageUrl: Reference,
  /** The day its own page was read, when that is not the collection's (a product added after the collection was read). */
  retrieved: z.iso.date({ error: "must be a date written YYYY-MM-DD" }).optional(),
  type: NonEmpty,
  description: Maybe,
  specs: z.array(z.looseObject({ label: z.string().nullable(), value: NonEmpty, sourceUrl: Reference })).default([]),
  finishes: z.array(z.looseObject({ name: NonEmpty, code: Maybe })).default([]),
  images: z.array(CollectedImage).default([]),
  documents: z.array(CollectedDocument).default([]),
  /** The table its own sheet prints (a tap's flow rate at each pressure), row by row: shown where the sidecar's products.technical maps it. */
  technical: z.array(CollectedTechnicalRow).optional(),
  /** The attributes its page prints («Water Saving»), each its printed words or a printed text with its source: shown where the sidecar's products.features asks. */
  features: z.array(z.union([NonEmpty, z.looseObject({ text: NonEmpty, sourceUrl: Reference })])).optional(),
  /** The document pages its shown facts are printed on («ASLAI.pdf#page=2»), each one of its documents or the collection's: they join its sources (cites.ts). */
  cites: z.array(NonEmpty).optional(),
  /**
   * What its source says is sold separately or required (a different handle ordered as its own article, a built-in part
   * with its code), each a printed text with its source: shown where the sidecar's products.separate asks, as the
   * record's scope.separate.
   */
  separate: z.array(z.looseObject({ text: NonEmpty, sourceUrl: Reference })).optional(),
  /** The groups its page prints its finishes in, each its heading and the names under it, in order: shown where the sidecar's products.finishGroups asks. */
  finishGroups: z.array(z.looseObject({ heading: NonEmpty, finishes: z.array(NonEmpty) })).optional(),
});

export const CollectedSchema = z.looseObject({
  retrieved: z.iso.date({ error: "must be a date written YYYY-MM-DD" }),
  brand: z.looseObject({ name: NonEmpty, site: Maybe }),
  collection: z.looseObject({
    name: NonEmpty,
    category: NonEmpty,
    pageUrl: Reference,
    designer: Maybe,
    intro: z.array(PrintedText).default([]),
    features: z.array(PrintedText).default([]),
    colours: z.array(CollectedOption).default([]),
    finishes: z.array(CollectedOption).default([]),
    surfaces: z.array(CollectedSurface).default([]),
    sizes: z.array(CollectedSize).default([]),
    decors: z.array(CollectedDecor).default([]),
    technical: z.array(CollectedTechnicalRow).default([]),
    applications: z.array(CollectedApplication).default([]),
    images: z.array(CollectedImage).default([]),
    documents: z.array(CollectedDocument).default([]),
    materialCharts: z.array(CollectedChart).optional(),
    /** The document pages the collection's copy draws on beyond its facts' own (a count of articles read off a price list's blocks): they join its sources. */
    cites: z.array(NonEmpty).optional(),
  }),
  products: z.array(CollectedProduct).default([]),
  notes: z.array(z.string()).default([]),
});
export type Collected = z.output<typeof CollectedSchema>;
export type CollectedTechnicalEntry = z.output<typeof CollectedTechnicalRow>;
export type CollectedDecorEntry = z.output<typeof CollectedDecor>;
export type CollectedImageEntry = z.output<typeof CollectedImage>;
export type CollectedDocumentEntry = z.output<typeof CollectedDocument>;
export type CollectedProductEntry = z.output<typeof CollectedProduct>;
export type CollectedChartEntry = z.output<typeof CollectedChart>;

// ---------------------------------------------------------------- the sidecars

const Slug = z.string().regex(SLUG_PATTERN, { error: "must be lowercase letters and digits in hyphen-separated groups" });
const Copy = z.strictObject({ el: NonEmpty, en: NonEmpty });
const Position = z.string().regex(/^[a-z0-9.%\s-]+$/i, { error: "must be a CSS object-position such as 50% 40%" });

/** A printed value the page shows corrected: `printed` is in the photograph's caption, `use` is printed elsewhere. */
const Fix = z.strictObject({ printed: NonEmpty, use: NonEmpty, note: NonEmpty });
/**
 * A photograph of collected.json in one of the record's slots, with its Greek and English alt text. `caption` "none" says
 * that its printed caption is a title or a file name, not a list of what is shown by role: no «Στη φωτογραφία» rows.
 */
const Picture = z.strictObject({
  file: NonEmpty,
  alt: Copy,
  position: Position.optional(),
  fixes: z.array(Fix).default([]),
  caption: z.enum(["rows", "none"]).default("rows"),
  /**
   * What the picture shows, named as collected.json prints it («83.10 KOREN»), with the proof that ties the picture to it:
   * the picture's caption, the same in both languages.
   */
  shows: z.strictObject({ name: NonEmpty, proof: NonEmpty }).optional(),
});

/** Which rows of a technical table an entry means: those whose value under each named key is one of the listed ones. */
const RowMatch = z.record(z.string(), z.array(z.string()).min(1));

/** A value the collector read wrong: `printed` is what the row holds, `use` what the source prints (proved by its text). */
const TechnicalFix = z.strictObject({ label: NonEmpty, rows: RowMatch.optional(), field: NonEmpty, printed: NonEmpty, use: NonEmpty, note: NonEmpty });
/** Rows the record does not show, with the reason. */
const TechnicalLeaveOut = z.strictObject({ label: NonEmpty, rows: RowMatch.optional(), note: NonEmpty });
/**
 * Cells the source prints blank, by row label and column heading, with where it prints them so: kept blank (""), not
 * unknown (null), which is a cell no one has read.
 */
const TechnicalBlank = z.strictObject({ label: NonEmpty, norm: NonEmpty.optional(), column: NonEmpty, note: NonEmpty });
/**
 * Rows whose norm the source prints and no one has read into collected.json, by label (and which rows), with where it is
 * printed: the norm stays null, unknown. Every other row collected.json prints without a norm prints none, and holds ""
 * (as Glam Luxe's sheets print ISO 10545-2, -4 and -6 beside three rows collected.json does not tie).
 */
const TechnicalUnreadNorm = z.strictObject({ label: NonEmpty, rows: RowMatch.optional(), note: NonEmpty });

/** A technical table: the column each printed value goes to, corrections proved by a source text, and rows left out. */
const TechnicalMap = z.strictObject({
  /** The line under the table: the document and pages the values come from, in both languages. */
  source: Copy,
  /** Each column's heading as printed, the row key holding its value, and which rows it takes (all when `rows` is absent). */
  columns: z.array(z.strictObject({ heading: NonEmpty, value: NonEmpty, rows: RowMatch.optional() })).min(1, { error: "names at least one column" }),
  fixes: z.array(TechnicalFix).default([]),
  leaveOut: z.array(TechnicalLeaveOut).default([]),
  blanks: z.array(TechnicalBlank).default([]),
  unreadNorms: z.array(TechnicalUnreadNorm).default([]),
});

/** The products an entry of a product's own table is for, each by its printed code (else its name): each sheet is a product's own. */
const ForProducts = { products: z.array(NonEmpty).min(1, { error: "names at least one product" }) };

/**
 * Each product's own technical table: the collection table's columns and source line, the same for every product; its
 * corrections, rows left out, blank cells and unread norms, each for the products it names (product-extras.ts).
 */
const ProductTechnicalMap = TechnicalMap.extend({
  fixes: z.array(TechnicalFix.extend(ForProducts)).default([]),
  leaveOut: z.array(TechnicalLeaveOut.extend(ForProducts)).default([]),
  blanks: z.array(TechnicalBlank.extend(ForProducts)).default([]),
  unreadNorms: z.array(TechnicalUnreadNorm.extend(ForProducts)).default([]),
});

/** Decors printed with codes: one product of the collection per value of the decor rows' key `by` (a family of decors). */
const DecorProducts = z.strictObject({
  by: NonEmpty,
  /** Each product's type line, by the value of `by`. */
  types: z.record(z.string(), Copy),
  imageMode: z.enum(IMAGE_MODES),
  /** How each row's own photograph shows that row: the proof that ties a finish to its photograph. */
  proof: NonEmpty,
  /** Families whose rows all print one drawing, which shows the piece and no colour: no finish is tied to it (the reason, in the product's unknown). */
  shared: z.record(z.string(), NonEmpty).default({}),
  /**
   * Families whose rows name no colour of the collection but one of the family's own variants (a decor in two colourways,
   * «… Deco 01 60120», «… Deco 02 60120 Kry»): each family's variant names and where the source names them (decor-variants.ts).
   */
  variants: z
    .record(
      z.string(),
      z.strictObject({
        names: z
          .array(NonEmpty)
          .min(1, { error: "names at least one variant" })
          .refine((names) => new Set(names).size === names.length, { error: "names each variant once" }),
        proof: NonEmpty,
      }),
    )
    .default({}),
  /**
   * Decor rows whose photograph, seen, shows another row (the page prints another card's photograph on the row's card):
   * each by the row's printed code, the image collected.json ties it to, and the note why. Its finish shows no picture,
   * as a row printed without one, and the note goes to the product's unknown (decor-products.ts).
   */
  untied: z
    .array(z.strictObject({ code: NonEmpty, image: NonEmpty, note: NonEmpty }))
    .refine((entries) => new Set(entries.map((entry) => entry.code)).size === entries.length, { error: "names each code once" })
    .default([]),
});

/**
 * A printed spec label's place: a field of the family (its label when not the field's), with `words: true` where its values
 * take the site's word list's Greek on Greek pages (as 4Design's mill spacing); or left out with the reason.
 */
const SpecTarget = z.union([z.strictObject({ key: NonEmpty, label: Copy.optional(), words: z.literal(true).optional() }), z.strictObject({ leaveOut: NonEmpty })]);

/** The uses a printed type line names, each once. */
const Uses = z
  .array(z.enum(PRODUCT_USES))
  .min(1, { error: "lists at least one use" })
  .refine((uses) => new Set(uses).size === uses.length, { error: "lists each use once" });

/** What the sidecar says of one product, found by its printed code, else its name. */
const ProductItem = z.strictObject({
  /**
   * The name of each part of its combined finishes («Crystal clear / Chrome»: glass, handle), in the parts' order, each
   * a word its type line, description or spec labels print (English, with its Greek), and where the source says so.
   */
  finishParts: z.strictObject({ names: z.array(Copy).min(1, { error: "names a part" }), proof: NonEmpty }).optional(),
  /** The alt text of a picture it shows, by file, written once the picture was seen (the generic line names only the product). */
  alts: z.record(z.string(), Copy).default({}),
  /**
   * A picture's caption, by file, written once the picture was seen (by the owner's decision, room photographs in a
   * product's own gallery, as Flaminia App's seats have, are captioned by role): the products it shows, each by its role
   * in both languages and by its printed code, with the proof that ties the picture to them. Each code is a product of
   * collected.json that the picture's file name prints; each role's English is words of that product's printed type line.
   */
  captions: z
    .record(z.string(), z.strictObject({ shows: z.array(z.strictObject({ role: Copy, product: NonEmpty })).min(1, { error: "names at least one product" }), proof: NonEmpty }))
    .default({}),
  /** A finish tied to its own picture, with the proof (the picture's page names the finish). */
  finishImages: z.array(z.strictObject({ finish: NonEmpty, image: NonEmpty, proof: NonEmpty })).default([]),
  /**
   * Pictures collected.json gives the product that, seen, do not show it (Mutina's data gives «Noses Glossy» the file of
   * «Nipples Glossy», for one): not shown and not written, each note in the product's unknown.
   */
  untied: z.array(z.strictObject({ image: NonEmpty, note: NonEmpty })).default([]),
  /**
   * Why its finishes are its own, though named like options of the collection (as Body's terracotta «Chalk» beside the
   * plain tiles' Chalk): no option's picture becomes the swatch of one of its finishes.
   */
  ownFinishes: NonEmpty.optional(),
  /** Its image mode, when its pictures are not those of the collection's other products (a close room photograph: context). */
  imageMode: z.enum(IMAGE_MODES).optional(),
  /** The products a source says go with it, by printed code or name, with the source. */
  related: z.array(z.strictObject({ product: NonEmpty, proof: NonEmpty })).default([]),
  /** The uses its printed type line names, when they differ from the list `products.uses` gives that line. */
  use: Uses.optional(),
  /** The printed type line to show, when the collected one carries more than the source prints: part of it. */
  type: NonEmpty.optional(),
  /** The summary: whole sentences of the printed description in English, and their Greek. */
  summary: Copy.optional(),
  /**
   * Its description, printed in capitals, set in sentence case in each language, by the owner's decision with accents
   * and with codes and model names as printed (sentence-case.ts checks it against the printed text); collected.json keeps
   * the capitals.
   */
  sentenceCase: Copy.optional(),
  /**
   * Printed codes its sentence case leaves out until a conflict between the maker's sources is settled (Zebis prints
   * one lacquer code in Greek, another in English); each code must be printed in the description, the transcription
   * must be the printed text less it, and the note goes to the product's unknown.
   */
  withheldCodes: z.array(z.strictObject({ code: NonEmpty, note: NonEmpty })).default([]),
  /**
   * Printed features the record does not show while the maker's sources disagree about them (a spout's length printed
   * one way in a price list and another in a magazine), each as printed, with the conflict, which goes to the
   * product's unknown (product-extras.ts).
   */
  withheldFeatures: z.array(z.strictObject({ feature: NonEmpty, note: NonEmpty })).default([]),
  /** The product's slug after the collection's, when its code would make a poor one. */
  slug: Slug.optional(),
  /** The photograph its card shows, one of its own. */
  card: NonEmpty.optional(),
  /**
   * A printed code the collector read short or wrong: not shown, and the reason goes to the product's unknown; or a
   * code the owner confirmed against the printed sheet: shown in place of the collected one, the sheet (one of the
   * product's printed files), its page and the confirmation's date cited in the record's sources.
   */
  code: z
    .union([
      z.strictObject({ leaveOut: NonEmpty }),
      z.strictObject({
        confirmed: z.strictObject({ code: NonEmpty, document: NonEmpty, page: NonEmpty, date: z.iso.date({ error: "must be a date written YYYY-MM-DD" }) }),
      }),
    ])
    .optional(),
  /** Printed labels this product does not show (the reason is in notes). */
  leaveOut: z.array(NonEmpty).default([]),
  unknown: z.array(NonEmpty).default([]),
  flags: z.array(NonEmpty).default([]),
});

export const SiteSidecarSchema = z.strictObject({
  slug: Slug,
  category: NonEmpty,
  sub: z.string().nullable().default(null),
  /** The products this record takes, when one collected file holds several collections: those whose key `by` holds `value`. */
  select: z.strictObject({ by: NonEmpty, value: NonEmpty }).optional(),
  /** The record's name when collected.json's carries a remark of the collector: a name collected.json prints. */
  name: z.strictObject({ use: NonEmpty, note: NonEmpty }).optional(),
  /** Which collected list is the record's options: its colours (with its surfaces), its surfaces alone, or its finishes. */
  options: z.enum(["colours", "surfaces", "finishes"]).optional(),
  /**
   * Finishes a collected document prints and the page does not (Aurelia's photographic catalogue): each printed code and
   * name, the document (one of collected.json's, with its extracted text, which must print both) and the page they are
   * on. They are the collection's finishes; no picture is tied to them. Refused beside finishes collected.json prints.
   */
  printedFinishes: z
    .strictObject({
      document: NonEmpty,
      page: NonEmpty,
      finishes: z.array(z.strictObject({ code: NonEmpty, name: NonEmpty })).min(1, { error: "names at least one finish" }),
    })
    .optional(),
  /** Each collected colour is one colour in one surface, named by that surface's codeKey («White Matt»): the record's colours are the names it wraps. */
  coloursBySurface: z.boolean().default(false),
  /** What the source calls the options when it is not the family's word («Υφές» for textures): each option's group. */
  optionsGroup: Copy.optional(),
  copy: z.strictObject({ summary: Copy, intro: Copy, source: NonEmpty, greek: z.enum(["translated", "printed"]) }),
  facts: z.array(Copy).default([]),
  /** Key facts the facts cannot give; `words: true` gives a value written as printed the word list's Greek. */
  keyFacts: z.array(z.strictObject({ label: Copy, value: z.union([NonEmpty, Copy]), words: z.literal(true).optional() })).default([]),
  /** The Greek of a printed English string the record shows: a decor's surface, a product's type, a label. */
  glossary: z.record(z.string(), NonEmpty).default({}),
  surfaces: z
    .array(
      z.strictObject({
        name: NonEmpty,
        id: Slug,
        label: NonEmpty.optional(),
        desc: Copy.optional(),
        codeKey: z.string().includes("{colour}", { error: 'must contain "{colour}"' }).default("{colour}"),
      }),
    )
    .default([]),
  optionImages: z.array(z.strictObject({ option: NonEmpty, image: NonEmpty, surfaces: z.array(NonEmpty).default([]), proof: NonEmpty })).default([]),
  /** Images collected.json ties to an option that no proof backs: they stay untied, for the reason given. */
  untied: z.array(z.strictObject({ image: NonEmpty, note: NonEmpty })).default([]),
  applications: z.array(z.strictObject({ from: NonEmpty, as: z.array(z.enum(APPLICATIONS)) })).default([]),
  formatGroups: z.array(z.enum(FORMAT_GROUPS)).default([]),
  /** A caption's printed role ("FLOOR") and the role key it stands for ("floor", a key of the ds.roles messages). */
  roles: z.record(z.string(), NonEmpty).default({}),
  /** The hero is left out where the source prints no opening photograph (as for Euval's Matheria). */
  media: z.strictObject({ card: Picture, hero: Picture.optional(), portraits: z.tuple([Picture, Picture]).optional(), wide: Picture.optional() }),
  downloads: z.array(z.strictObject({ document: NonEmpty, label: Copy })).default([]),
  technical: TechnicalMap.optional(),
  /**
   * The configurations collected.json prints (Street's sheet): the columns shown, by the row key holding each value, and
   * whether every row has been read. A column marked `words: true` (as Street's «prof.») gives its cells the site's word
   * list's Greek on Greek pages, figures and codes as printed.
   */
  configurations: z
    .strictObject({
      source: Copy,
      complete: z.boolean(),
      note: Copy.optional(),
      columns: z.array(z.strictObject({ value: NonEmpty, label: Copy, words: z.literal(true).optional() })).min(1, { error: "names at least one column" }),
      /**
       * A cell the maker misprinted («WHITINN WALLS»), shown as the maker's own words printed under the same column on
       * another row («WITHIN WALLS»); the note, saying which pages print what, goes to the record's unknown.
       */
      fixes: z.array(z.strictObject({ value: NonEmpty, printed: NonEmpty, use: NonEmpty, note: NonEmpty })).default([]),
    })
    .optional(),
  /**
   * The model codes collected.json prints in captions (`collection.models`) and the builds it prints (`collection.versions`):
   * each code's photographs are empty frames while they are "pending" (not on file); each build by its printed name, with
   * its facts in words collected.json prints.
   */
  codes: z
    .strictObject({
      source: Copy,
      note: Copy.optional(),
      photos: z.literal("pending"),
      builds: z.array(z.strictObject({ version: NonEmpty, name: Copy, facts: z.array(Copy).default([]) })).default([]),
    })
    .optional(),
  /**
   * The colour charts collected.json lists (`collection.materialCharts`), every one, each by its file with the id the
   * record gives it, its alt text, and its caption, the chart's printed headings in sentence case: the Greek the chart's
   * own, the English the headings the collected options print over the chart's codes (their `group`). charts.ts checks
   * both.
   */
  charts: z.array(z.strictObject({ file: NonEmpty, id: Slug, alt: Copy, caption: Copy })).default([]),
  decorProducts: DecorProducts.optional(),
  /** The lead of a decor line printed without codes, for one decor and for several (default: «Διακοσμητικό», «Διακοσμητικά»). */
  decorLines: z.strictObject({ one: Copy, other: Copy }).optional(),
  products: z
    .strictObject({
      imageMode: z.enum(IMAGE_MODES),
      /** The slug the products' addresses start with, when not the collection's: kept when a collection is split (Decor Walther). */
      slugPrefix: Slug.optional(),
      /** The collected kinds of photograph a product shows (all when absent). */
      imageKinds: z.array(NonEmpty).min(1).optional(),
      /** Every printed label of the products' specs: the family's field it goes to, or left out with the reason. */
      specs: z.record(z.string(), SpecTarget).default({}),
      /**
       * The family's fields whose key facts each product's card states (a wall panel's finish thickness and mill spacing),
       * because they tell the record's products apart; each as «label: value», in the key facts' order.
       */
      cardFacts: z
        .array(NonEmpty)
        .min(1, { error: "names at least one field" })
        .refine((keys) => new Set(keys).size === keys.length, { error: "names each field once" })
        .optional(),
      items: z.record(z.string(), ProductItem).default({}),
      /**
       * Collected products the record leaves out whole, by the editor's decision (Fima Slide's F5081/5N, by the owner's
       * word of 2026-12-05), each by its printed code or name, with the note saying why, which goes to the collection's
       * unknown; collected.json keeps each as printed (left-out-products.ts).
       */
      leaveOut: z.array(z.strictObject({ product: NonEmpty, note: NonEmpty })).default([]),
      /**
       * The uses each printed type line names, by the line as collected.json prints it: a product of that line lists
       * them; a line not given here lists none, and the page groups it by its words.
       */
      uses: z.record(z.string(), Uses).default({}),
      /**
       * A type line printed in capitals, by the line as collected.json prints it, set in sentence case: its English the
       * printed line's words, its Greek the glossary's (sentence-case.ts checks both).
       */
      typeLines: z.record(z.string(), Copy).default({}),
      /**
       * Each finish's own picture (an item's finishImages) is a sample of the finish's material, not the product in that
       * finish (as for Inda's Testadura): the finish takes it as its swatch as well, so that the fittings cells show the
       * finish as a dot with its sample, and keeps it as its `image` for the product's page. Each such picture is one
       * collected.json marks as a swatch.
       */
      finishSamples: z.boolean().default(false),
      /**
       * Where a product printed with its description in Greek (`descriptionLang` "el", as Zebis's) prints its English:
       * a dotted path on the product to a text or a list of printed lines. The summary is the Greek and that English,
       * as printed.
       */
      englishDescription: NonEmpty.optional(),
      /** A file's collected title that carries the collector's remark, and the part of it the source prints, which the file is offered under. */
      documentTitles: z.record(z.string(), NonEmpty).default({}),
      /**
       * Each product's own technical table, from the rows its entry prints under `technical` (a tap's flow rate at each
       * pressure, from its technical sheet): the collection table's columns, source line and rules (technical.ts), read
       * for each product that prints rows, each correction for the products it names (product-extras.ts).
       */
      technical: ProductTechnicalMap.optional(),
      /**
       * Each product's printed features (the attributes its page prints, «Water Saving»), each once, shown as its
       * features in Greek through the glossary, but one its summary already states (product-extras.ts). Opt-in.
       */
      features: z.literal(true).optional(),
      /**
       * Each product's printed parts sold separately or required (products[].separate), each once, shown as its scope's
       * separate list in Greek through the glossary, but one its summary already states (product-extras.ts). Opt-in.
       */
      separate: z.literal(true).optional(),
      /**
       * Groups of the printed parts sold separately that are articles a visitor picks (Fima Slide's handles and rosettes,
       * by the owner's word of 2026-12-05), by the printed part that heads each (the block's sentence), as finishGroups
       * keys its headings: the group's id, the heading's Greek, and its articles, each by its part's printed text, the
       * name and code that text prints, and its picture with the proof. On a product that prints the heading and an
       * article, each article is an option of the group with `separate: true` after the product's own finishes, labelled
       * by the heading, and the heading and the articles leave the scope's separate list (separate-groups.ts). With
       * products.separate.
       */
      separateGroups: z
        .record(
          z.string(),
          z.strictObject({
            id: Slug,
            el: NonEmpty,
            articles: z
              .array(z.strictObject({ part: NonEmpty, name: NonEmpty, code: NonEmpty, picture: z.strictObject({ image: NonEmpty, proof: NonEmpty }).optional() }))
              .min(1, { error: "names at least one article" }),
          }),
        )
        .default({}),
      /**
       * The picture of a product finish that is no option of the collection (Fima's handles and rosettes, ordered
       * separately), by its printed name: an image collected.json lists, with the proof that ties it; every product
       * finish of that name takes it as its swatch (finish-swatches.ts).
       */
      finishSwatches: z.array(z.strictObject({ finish: NonEmpty, image: NonEmpty, proof: NonEmpty })).default([]),
      /**
       * The groups each product's page prints its finishes in (Ceramica Cielo's washbasin colours, cabinet lacquers and
       * woods): each printed heading with its Greek and the id its finishes take after it, and the finishes of one group
       * the record withholds while the maker's sources disagree, each with the note (finish-groups.ts). Opt-in.
       */
      finishGroups: z
        .strictObject({
          headings: z.record(z.string(), z.strictObject({ id: Slug, el: NonEmpty })),
          withheld: z.array(z.strictObject({ product: NonEmpty, heading: NonEmpty, finish: NonEmpty, note: NonEmpty })).default([]),
        })
        .optional(),
    })
    .optional(),
  /**
   * A line whose patterns the page prints as variants (as 4Design's): each variant of the selected products' list
   * `from` becomes a product of the record, named as printed, with its picture, the line's printed specs, the values of
   * its sheet named in `sheetSpecs` (by path, with the label they are shown under) and its sheet as its file.
   * `lineFields` and `variantFields` give the reason for every printed field of the line and of a variant that no
   * product carries (a variant's sheet field as "sheet.<key>"); `unknown` goes to every such product.
   */
  variantProducts: z
    .strictObject({
      from: NonEmpty,
      sheetSpecs: z.record(z.string(), NonEmpty).default({}),
      lineFields: z.record(z.string(), NonEmpty).default({}),
      variantFields: z.record(z.string(), NonEmpty).default({}),
      unknown: z.array(NonEmpty).default([]),
    })
    .optional(),
  /**
   * Lists collected.json prints for the maker's whole range, which no source ties to this collection (as Euval's general
   * sizes, thicknesses and surfaces beside Matheria's colours): the record shows none of their entries, and each reason
   * goes to the record's unknown.
   */
  brandWide: z.strictObject({ surfaces: NonEmpty.optional(), sizes: NonEmpty.optional() }).optional(),
  /**
   * Collected lists withheld whole while their own sources disagree (as 4Design's three finish lists), each with the
   * conflict, which goes to unknown.
   */
  withheldLists: z.strictObject({ finishes: NonEmpty.optional(), surfaces: NonEmpty.optional(), sizes: NonEmpty.optional() }).optional(),
  /** Printed fields of collected.json the record does not show, by path ("collection.year", "products[].versions"), with the reason. */
  leftOut: z.record(z.string(), NonEmpty).default({}),
  /**
   * Printed codes the record does not show until a conflict between sources is settled (as Pierre Vive's PV042 and
   * PV057, SensiTerre's brick), each with the conflict: its cell is left out, a size row or decor family left with no
   * code is dropped, and the note goes to the record's unknown.
   */
  withheld: z.array(z.strictObject({ code: NonEmpty, note: NonEmpty })).default([]),
  /**
   * Size rows printed without codes that the record does not show until a conflict between the maker's own sources is
   * settled (as Impregnati's JUMBO SPINA 45° and SUPERDOGHE 260), by the row's printed name, each with the conflict,
   * which goes to the record's unknown.
   */
  withheldFormats: z.array(z.strictObject({ name: NonEmpty, note: NonEmpty })).default([]),
  /** What a mark printed in the sizes or thicknesses means («*»), in words collected.json prints, and their Greek. */
  formatLegend: z.array(z.strictObject({ badge: NonEmpty, meaning: Copy })).default([]),
  /**
   * Whether English words a printed size holds read in Greek on Greek pages, by the owner's decision (Impregnati's
   * «width», «length»): matched whole, their Greek the site's one word list's (words.ts); the figures, units,
   * punctuation, marks and a format's name stay as printed, and English pages keep the printed text (size-words.ts).
   * Opt-in: without it every size stays one printed string. It concerns the size (the row's format and the sizes key
   * fact), not a real size's note.
   */
  sizeWords: z.boolean().default(false),
  /**
   * The Greek of a printed finish or option name that describes it in English (by the owner's decision descriptive
   * words read in Greek and colour names as printed: Ceramica Cielo's «gloss white»): on Greek pages the collection's
   * option and each product's finish of that name read in Greek, on English pages as printed; a name not listed (a
   * colour's own name) stays as printed. Opt-in; a name collected.json does not print is refused.
   */
  optionNames: z.record(NonEmpty, NonEmpty).optional(),
  /**
   * Whether the record states its printed sizes as a key fact («Μέγεθος», «Μεγέθη»; default true). False where the band's
   * sizes tab lists the formats by name and the key fact would repeat them as one long line (as Impregnati's).
   */
  sizeFact: z.boolean().default(true),
  /**
   * The one thickness the record states, where its size rows print one thickness in forms that differ only by the
   * format legend's marks (Impregnati's «mm. 15 (nobile 4 mm.)*» beside «mm. 15 (nobile 4 mm.)»): `use`, one of the
   * printed forms, as printed; each row keeps its own, and `note`, saying which sources print which, goes to unknown.
   */
  thickness: z.strictObject({ use: NonEmpty, note: NonEmpty }).optional(),
  enquiry: z.array(z.enum(ENQUIRY_TYPES)).min(1, { error: "names at least one request type" }),
  unknown: z.array(NonEmpty).default([]),
  flags: z.array(NonEmpty).default([]),
  /** For the person who keeps the sidecar: never written to the record. */
  notes: z.array(NonEmpty).default([]),
});
export type SiteSidecar = z.output<typeof SiteSidecarSchema>;
export type PictureChoice = z.output<typeof Picture>;
export type TechnicalMapping = z.output<typeof TechnicalMap>;
export type ProductTechnicalMapping = z.output<typeof ProductTechnicalMap>;
export type RowMatcher = z.output<typeof RowMatch>;
export type ProductItemSidecar = z.output<typeof ProductItem>;

export const BrandSidecarSchema = z.strictObject({
  slug: Slug,
  name: NonEmpty,
  legal: NonEmpty.optional(),
  website: HttpUrl.optional(),
  status: z.enum(STATUSES).default("review"),
  summary: Copy,
  /** A document's file name and its one copy in the brand folder, for collections that cite it without holding it. */
  documents: z.record(z.string(), NonEmpty).default({}),
  sources: z
    .array(
      z.strictObject({
        label: NonEmpty,
        document: NonEmpty.optional(),
        url: HttpUrl.optional(),
        page: NonEmpty.optional(),
        /** The date the source was read; a collection's digest dates an undated one by its own retrieval. */
        retrieved: z.iso.date({ error: "must be a date written YYYY-MM-DD" }).optional(),
      }),
    )
    .min(1, { error: "names at least one source" }),
  unknown: z.array(NonEmpty).default([]),
  /**
   * The maker's permission to publish its photographs, and who states it: the digest writes them cleared, naming the
   * source. `drawings`: who states that the drawings cut from the maker's data sheets are covered too; a drawing cut
   * from a data sheet names it, and stays under review where the brand file does not state it.
   */
  rights: z.strictObject({ source: NonEmpty, drawings: NonEmpty.optional() }).optional(),
});
export type BrandSidecar = z.output<typeof BrandSidecarSchema>;

export function parseCollected(data: unknown, file: string): Collected {
  return parseWith(CollectedSchema, data, file);
}

export function parseSiteSidecar(data: unknown, file: string): SiteSidecar {
  return parseWith(SiteSidecarSchema, data, file);
}

export function parseBrandSidecar(data: unknown, file: string): BrandSidecar {
  return parseWith(BrandSidecarSchema, data, file);
}
