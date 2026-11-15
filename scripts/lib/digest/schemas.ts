// The digest step's three inputs, validated at the boundary (scraping/README.md, "From collected.json to a site record"):
//   data/collected.json  what the collector read, as printed (scraping/schemas/FIELDS.md); only the fields the digest reads
//                        are checked, the rest pass through untouched
//   data/site.json       the hand-written sidecar: only what the facts cannot give (slug, place, copy, images, glossary)
//   <BRAND>/brand.json   the brand's own values, once per brand folder
// A value of the wrong form stops the digest with "<file>: <field>: <problem>", every problem on its own line.
import { z } from "zod";
import { APPLICATIONS, ENQUIRY_TYPES, FORMAT_GROUPS, IMAGE_MODES, SLUG_PATTERN, STATUSES } from "../../../lib/content/constants.ts";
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

const PrintedText = z.looseObject({ lang: z.string(), text: z.string(), sourceUrl: Reference });
const CollectedImage = z.looseObject({ file: NonEmpty, kind: Maybe, caption: Maybe, width: Pixels, height: Pixels, sourceUrl: Reference, url: Maybe });
const CollectedDocument = z.looseObject({ file: Maybe, url: Maybe, title: NonEmpty, kind: Maybe });
const CollectedOption = z.looseObject({ name: NonEmpty, code: Maybe, codes: Codes.optional(), swatch: Maybe, sourceUrl: Reference });
const CollectedSurface = z.looseObject({ name: NonEmpty, description: Maybe, swatch: Maybe, sourceUrl: Reference });
const CollectedSize = z.looseObject({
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
  surface: Maybe,
  colours: z.array(NonEmpty).default([]),
  codes: Codes.default({}),
  code: Maybe,
  sourceUrl: Reference,
});
const CollectedProduct = z.looseObject({
  name: NonEmpty,
  code: Maybe,
  pageUrl: Reference,
  type: NonEmpty,
  description: Maybe,
  specs: z.array(z.looseObject({ label: z.string().nullable(), value: NonEmpty, sourceUrl: Reference })).default([]),
  finishes: z.array(z.looseObject({ name: NonEmpty, code: Maybe })).default([]),
  images: z.array(CollectedImage).default([]),
  documents: z.array(CollectedDocument).default([]),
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
    technical: z.array(z.unknown()).default([]),
    applications: z.array(z.looseObject({ text: NonEmpty, sourceUrl: Reference })).default([]),
    images: z.array(CollectedImage).default([]),
    documents: z.array(CollectedDocument).default([]),
  }),
  products: z.array(CollectedProduct).default([]),
  notes: z.array(z.string()).default([]),
});
export type Collected = z.output<typeof CollectedSchema>;
export type CollectedImageEntry = z.output<typeof CollectedImage>;
export type CollectedDocumentEntry = z.output<typeof CollectedDocument>;
export type CollectedProductEntry = z.output<typeof CollectedProduct>;

// ---------------------------------------------------------------- the sidecars

const Slug = z.string().regex(SLUG_PATTERN, { error: "must be lowercase letters and digits in hyphen-separated groups" });
const Copy = z.strictObject({ el: NonEmpty, en: NonEmpty });
const Position = z.string().regex(/^[a-z0-9.%\s-]+$/i, { error: "must be a CSS object-position such as 50% 40%" });

/** A printed value the page shows corrected: `printed` is in the photograph's caption, `use` is printed elsewhere. */
const Fix = z.strictObject({ printed: NonEmpty, use: NonEmpty, note: NonEmpty });
/** A photograph of collected.json in one of the record's slots, with its Greek and English alt text. */
const Picture = z.strictObject({ file: NonEmpty, alt: Copy, position: Position.optional(), fixes: z.array(Fix).default([]) });

export const SiteSidecarSchema = z.strictObject({
  slug: Slug,
  category: NonEmpty,
  sub: z.string().nullable().default(null),
  /** Which collected list is the record's options: its colours (with its surfaces), its surfaces alone, or its finishes. */
  options: z.enum(["colours", "surfaces", "finishes"]).optional(),
  /** What the source calls the options when it is not the family's word («Υφές» for textures): each option's group. */
  optionsGroup: Copy.optional(),
  copy: z.strictObject({ summary: Copy, intro: Copy, source: NonEmpty, greek: z.enum(["translated", "printed"]) }),
  facts: z.array(Copy).default([]),
  keyFacts: z.array(z.strictObject({ label: Copy, value: z.union([NonEmpty, Copy]) })).default([]),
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
  applications: z.array(z.strictObject({ from: NonEmpty, as: z.array(z.enum(APPLICATIONS)) })).default([]),
  formatGroups: z.array(z.enum(FORMAT_GROUPS)).default([]),
  /** A caption's printed role ("FLOOR") and the system's role key it stands for ("floor"). */
  roles: z.record(z.string(), NonEmpty).default({}),
  media: z.strictObject({ card: Picture, hero: Picture, portraits: z.tuple([Picture, Picture]).optional(), wide: Picture.optional() }),
  downloads: z.array(z.strictObject({ document: NonEmpty, label: Copy })).default([]),
  products: z.strictObject({ imageMode: z.enum(IMAGE_MODES) }).optional(),
  enquiry: z.array(z.enum(ENQUIRY_TYPES)).min(1, { error: "names at least one request type" }),
  unknown: z.array(NonEmpty).default([]),
  flags: z.array(NonEmpty).default([]),
  /** For the person who keeps the sidecar: never written to the record. */
  notes: z.array(NonEmpty).default([]),
});
export type SiteSidecar = z.output<typeof SiteSidecarSchema>;
export type PictureChoice = z.output<typeof Picture>;

export const BrandSidecarSchema = z.strictObject({
  slug: Slug,
  name: NonEmpty,
  legal: NonEmpty.optional(),
  website: HttpUrl.optional(),
  status: z.enum(STATUSES).default("review"),
  summary: Copy,
  /** A document's file name and its one copy in the brand folder, for collections that cite it without holding it. */
  documents: z.record(z.string(), NonEmpty).default({}),
  sources: z.array(z.strictObject({ label: NonEmpty, document: NonEmpty.optional(), url: HttpUrl.optional(), page: NonEmpty.optional() })).min(1, { error: "names at least one source" }),
  unknown: z.array(NonEmpty).default([]),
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
