// The collection format: one strict record per brand, collection and product, built from categories.json.
//
// It mirrors the site's own record types (lib/content/schemas/records.ts) so that a collected record maps onto a site
// record without guessing, but it is stricter about provenance: every value is the supplier's text as printed, an unknown
// value is null and never omitted, and every record names its sources. Copy in Greek stays null until it is translated.
import { readFileSync } from "node:fs";
import { z } from "zod";

const here = import.meta.dirname;
const read = (path) => JSON.parse(readFileSync(`${here}/${path}`, "utf8"));

export const SCHEMA_VERSION = 1;
export const CATEGORIES = read("categories.json");
const TAXONOMY = read("../../content/taxonomy/categories.json");

export const RECORD_STATUSES = ["placeholder", "review"]; // "published" is the site's decision, never the collector's
export const OPTION_STATUSES = ["documented", "unavailable", "unknown"];
export const IMAGE_RIGHTS = ["cleared", "review", "none"];
export const DOWNLOAD_TYPES = ["PDF", "DWG", "DXF", "3DS", "ZIP"];
export const APPLICATIONS = ["floor", "wall", "outdoor", "pool", "worktop"];
export const FORMAT_GROUPS = ["slab", "tile", "small", "brick"];
export const MEDIA_ROLES = ["product", "ambient", "detail", "drawing", "swatch", "certification", "editorial", "cover", "portrait"];
export const DOWNLOAD_KINDS = [
  "catalogue",
  "technical-manual",
  "technical-sheet",
  "product-details",
  "technical-drawing",
  "assembly-instructions",
  "spare-parts",
  "care",
  "certificate",
  "cad-2d",
  "cad-3d",
  "other",
];

// ---------------------------------------------------------------- primitives
const text = z.string().regex(/\S/, { error: "must not be empty" });
/** A value exactly as the supplier prints it, or null when the source is silent. */
const printed = text.nullable();
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: "must be lowercase letters and digits in hyphen-separated groups" });
const date = z.iso.date({ error: "must be a date written YYYY-MM-DD" });
const url = z.url({ protocol: /^https?$/, error: "must be an http or https address" });
const localized = z.strictObject({ en: printed, el: printed }).meta({ description: "English as printed; Greek stays null until it is translated" });

const Source = z.strictObject({ label: text, url: url.nullable(), file: z.string().nullable(), page: printed, retrieved: date });
const Finish = z.strictObject({
  id: slug,
  name: text,
  code: printed,
  optionCode: printed,
  baseMaterial: printed,
  ral: printed,
  appliesTo: printed,
  family: printed,
  swatchFile: z.string().nullable(),
  swatchUrl: url.nullable(),
  imageFile: z.string().nullable(),
  status: z.enum(OPTION_STATUSES),
  note: printed,
});
const Image = z.strictObject({
  file: z.string().nullable(),
  url: url.nullable(),
  role: z.enum(MEDIA_ROLES),
  caption: printed,
  alt: localized.nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  rights: z.enum(IMAGE_RIGHTS),
});
const Download = z.strictObject({
  kind: z.enum(DOWNLOAD_KINDS),
  label: text,
  type: z.enum(DOWNLOAD_TYPES),
  url: url.nullable(),
  file: z.string().nullable(),
  textFile: z.string().nullable().meta({ description: "The document's extracted text, when it was read" }),
  pages: z.number().int().positive().nullable(),
  sizeBytes: z.number().int().positive().nullable(),
  languages: z.array(text),
});
const Component = z.strictObject({ code: text, role: printed, note: printed });
const trilingual = z.strictObject({ en: printed, it: printed, fr: printed });
const SparePart = z.strictObject({
  position: printed,
  code: text,
  description: trilingual,
  validity: trilingual.nullable().meta({ description: "The supplier's from/until note for this part, as printed" }),
  irregular: z.boolean().meta({ description: "True when the sheet printed this row in a layout the reader could not split cleanly; rawLines then holds the text" }),
  rawLines: z.array(text),
});
const Drawing = z.strictObject({
  source: text,
  file: z.string().nullable(),
  values: z.array(text).meta({ description: "Numbers and labels printed in the drawing, in reading order. The text layer does not say which dimension each one is" }),
  note: printed,
});
const Certification = z.strictObject({ name: printed, file: z.string().nullable(), url: url.nullable() });
const FormatRow = z.strictObject({
  format: text,
  thickness: z
    .union([z.number().positive(), text])
    .nullable()
    .meta({ description: "Millimetres where the supplier prints «N mm»; else the printed text, unchanged («10 cm», «mm. 15 (nobile 4 mm.)*»)" }),
  codes: z.record(z.string(), printed).meta({ description: "Article code per finish id; null where the source is silent" }),
  label: printed,
  note: printed,
});
const Technical = z.strictObject({
  columns: z.array(text),
  source: text,
  rows: z.array(z.strictObject({ label: text, norm: printed, values: z.array(printed) })),
});
const Scope = z.strictObject({ included: z.array(text), separate: z.array(text), shown: z.array(text) });

const meta = {
  schemaVersion: z.literal(SCHEMA_VERSION),
  id: slug,
  slug,
  status: z.enum(RECORD_STATUSES),
};
const provenance = {
  images: z.array(Image),
  downloads: z.array(Download),
  sources: z.array(Source).min(1),
  unknown: z.array(text).meta({ description: "What the sources do not state, one sentence each" }),
  flags: z.array(text).meta({ description: "A conflict inside or between sources; a flagged record is not published until resolved" }),
  retrieved: date,
};

// ---------------------------------------------------------------- per-category records
const subsOf = (id) => (TAXONOMY.find((entry) => entry.id === id)?.subs ?? []).map((sub) => sub.id);
const idEqualsSlug = (record) => record.id === record.slug;

function specsShape(category) {
  const entries = category.specs.map((field) => {
    const type = field.list ? z.array(text) : printed;
    return [field.key, type.meta({ title: field.en, description: field.hint, "x-label-el": field.el, "x-site": "keyFacts" })];
  });
  return z.strictObject(Object.fromEntries(entries));
}

/** One article or model of one category: the site's Product. */
export function productSchema(category) {
  const subs = subsOf(category.id);
  return z
    .strictObject({
      ...meta,
      recordType: z.literal("product"),
      category: z.literal(category.id),
      sub: subs.length ? z.enum(subs).nullable() : z.null(),
      brand: slug,
      collection: slug.nullable(),
      name: text,
      code: printed,
      designer: printed,
      type: localized,
      summary: localized.nullable(),
      printedDescription: printed,
      printedDescriptionEl: printed.optional().meta({ description: "The supplier's own Greek description, verbatim, when its Greek site prints one" }),
      specs: specsShape(category),
      features: z.array(text).meta({ description: "Printed statements that no spec field takes, verbatim" }),
      components: z.array(Component),
      finishes: z.array(Finish),
      ...(category.formats ? { formats: z.array(FormatRow) } : {}),
      ...(category.technical ? { technical: Technical.nullable() } : {}),
      ...(category.scope ? { scope: Scope.nullable() } : {}),
      certifications: z.array(Certification),
      spareParts: z.array(SparePart),
      drawings: z.array(Drawing),
      related: z.array(slug),
      ...provenance,
    })
    .refine(idEqualsSlug, { error: "id and slug must be equal", path: ["slug"] });
}

/** A series or collection of one brand: the site's Collection. Tiles and parquet fill the matrix fields; the rest leave them empty. */
export function collectionSchema() {
  return z
    .strictObject({
      ...meta,
      recordType: z.literal("collection"),
      category: z.enum(CATEGORIES.map((category) => category.id)),
      sub: z.string().nullable(),
      brand: slug,
      name: text,
      designer: printed,
      summary: localized.nullable(),
      printedIntro: z.array(text).meta({ description: "The supplier's paragraphs about the series, verbatim, in order" }),
      printedIntroEl: z.array(text).optional().meta({ description: "The same paragraphs as the supplier's Greek site prints them, when it does" }),
      facts: z.array(text),
      factsEl: z.array(text).optional().meta({ description: "The Greek counterpart of facts, when the supplier's Greek site prints it" }),
      colours: z.array(Finish),
      surfaces: z.array(z.strictObject({ id: slug, name: text, desc: printed, thickness: z.array(z.union([z.number().positive(), text])) })),
      formats: z.record(z.string(), z.array(FormatRow)),
      formatLegend: z.array(z.strictObject({ badge: text, meaning: printed })),
      applications: z.array(z.enum(APPLICATIONS)),
      thickness: z.array(z.union([z.number().positive(), text])),
      formatGroups: z.array(z.enum(FORMAT_GROUPS)),
      technical: Technical.nullable(),
      ...provenance,
    })
    .refine(idEqualsSlug, { error: "id and slug must be equal", path: ["slug"] });
}

export function brandSchema() {
  return z
    .strictObject({
      ...meta,
      recordType: z.literal("brand"),
      name: text,
      legal: printed,
      website: url.nullable(),
      contact: printed,
      summary: localized.nullable(),
      printedDescription: printed,
      ...provenance,
    })
    .refine(idEqualsSlug, { error: "id and slug must be equal", path: ["slug"] });
}

/** The schema that checks one record, chosen by its recordType and category. */
export function schemaFor(record) {
  if (record?.recordType === "brand") return brandSchema();
  if (record?.recordType === "collection") return collectionSchema();
  const category = CATEGORIES.find((entry) => entry.id === record?.category);
  if (record?.recordType === "product" && category) return productSchema(category);
  throw new Error(`cannot choose a schema: recordType ${JSON.stringify(record?.recordType)}, category ${JSON.stringify(record?.category)}`);
}

// ---------------------------------------------------------------- blank records
const blankMeta = (recordType) => ({ schemaVersion: SCHEMA_VERSION, recordType, id: null, slug: null, status: "review" });
const blankProvenance = { images: [], downloads: [], sources: [], unknown: [], flags: [], retrieved: null };

export function blankProduct(category) {
  const specs = Object.fromEntries(category.specs.map((field) => [field.key, field.list ? [] : null]));
  return {
    ...blankMeta("product"),
    category: category.id,
    sub: null,
    brand: null,
    collection: null,
    name: null,
    code: null,
    designer: null,
    type: { en: null, el: null },
    summary: null,
    printedDescription: null,
    printedDescriptionEl: null,
    specs,
    features: [],
    components: [],
    finishes: [],
    ...(category.formats ? { formats: [] } : {}),
    ...(category.technical ? { technical: null } : {}),
    ...(category.scope ? { scope: null } : {}),
    certifications: [],
    spareParts: [],
    drawings: [],
    related: [],
    ...blankProvenance,
  };
}

export const blankCollection = () => ({
  ...blankMeta("collection"),
  category: null,
  sub: null,
  brand: null,
  name: null,
  designer: null,
  summary: null,
  printedIntro: [],
  printedIntroEl: [],
  facts: [],
  factsEl: [],
  colours: [],
  surfaces: [],
  formats: {},
  formatLegend: [],
  applications: [],
  thickness: [],
  formatGroups: [],
  technical: null,
  ...blankProvenance,
});

export const blankBrand = () => ({
  ...blankMeta("brand"),
  name: null,
  legal: null,
  website: null,
  contact: null,
  summary: null,
  printedDescription: null,
  ...blankProvenance,
});

export const jsonSchema = (schema) => z.toJSONSchema(schema, { target: "draft-2020-12", unrepresentable: "any" });
