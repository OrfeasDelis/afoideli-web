// The shared stored types as strict Zod schemas: an unknown key fails, an unknown value is null and never omitted.
// Formats that can be checked on one value alone (slugs of options, URLs, dates, paths under public/) are checked here;
// everything that needs another field or another file is the integrity pass's (lib/content/integrity).
import { z } from "zod";
import {
  DOWNLOAD_STATUSES,
  DOWNLOAD_TYPES,
  ENQUIRY_TYPES,
  ENTITY_TYPES,
  IMAGE_RIGHTS,
  OPTION_STATUSES,
  PAGE_KEYS,
  SLUG_PATTERN,
  STATUSES,
} from "../constants.ts";

// ---------------------------------------------------------------- primitives

/** A string with at least one visible character. */
export const NonEmpty = z.string().regex(/\S/, { error: "must not be empty" });

/** Copy in both languages. Emptiness and [PLACEHOLDER] parity are integrity rule 5. */
export const Localized = z.strictObject({ el: z.string(), en: z.string() });

/** A plain string only for what is written one way in both languages: names, codes and values as printed. */
export const Text = z.union([NonEmpty, Localized], { error: "must be a string, or an object with el and en strings" });

/** An id inside one record (an option, a surface): slug form, so "_" stays free for "no surfaces". */
export const LocalId = z.string().regex(SLUG_PATTERN, { error: "must be lowercase letters and digits in hyphen-separated groups" });

/** A file served from public/: begins with one slash, no query, hash, backslash, whitespace or ".." segment. */
export const PublicPath = z
  .string()
  .regex(/^\/(?!\/)[^\s?#\\]*$/, { error: "must be a path under public/, beginning with /" })
  .refine((path) => !path.split("/").includes(".."), { error: "must not contain a .. segment" });

/** A link that leaves the site: http or https only. */
export const HttpUrl = z.url({ protocol: /^https?$/, error: "must be an http or https address" });

/** A measurement as the supplier prints it, in millimetres: positive, never rounded. */
export const Measure = z.number().positive();

/**
 * A thickness as the supplier prints it: a number of millimetres where it prints «N mm», else the printed text itself
 * where it prints another unit or another order («10 cm», «mm. 15 (nobile 4 mm.)*»). The text is shown unchanged in both
 * languages: never converted, never re-punctuated.
 */
export const Thickness = z.union([
  Measure,
  z
    .string()
    .trim()
    .min(1)
    .refine((text) => !/^\d+(?:[.,]\d+)?\s?mm$/.test(text), { error: "a thickness printed «N mm» is stored as its number of millimetres" }),
]);

// ---------------------------------------------------------------- records and references

export const Source = z.strictObject({
  label: NonEmpty,
  file: z.string().nullable(),
  url: HttpUrl.optional(),
  page: z.string().optional(),
  retrieved: z.iso.date({ error: "must be a date written YYYY-MM-DD" }).optional(),
});

/** The fields every record type shares, spread into each. Slug and id format are integrity rule 1. */
export const metaShape = {
  id: z.string(),
  slug: z.string(),
  status: z.enum(STATUSES),
  sources: z.array(Source),
  order: z.number().optional(),
  unknown: z.array(z.string()).optional(),
  flags: z.array(z.string()).optional(),
  seo: z.strictObject({ title: Localized.optional(), description: Localized.optional() }).optional(),
};

export const EntityRef = z.strictObject({ type: z.enum(ENTITY_TYPES), id: z.string() });

export const LinkTarget = z.union(
  [z.strictObject({ page: z.enum(PAGE_KEYS) }), EntityRef, z.strictObject({ external: HttpUrl })],
  {
    error:
      `must be { page: ${PAGE_KEYS.join(" | ")} }, { type: ${ENTITY_TYPES.join(" | ")}, id } ` +
      "or { external: an http or https address }",
  },
);

export const EnquiryType = z.enum(ENQUIRY_TYPES);

export const Action = z.strictObject({
  label: Localized,
  target: LinkTarget,
  enquiry: EnquiryType.optional(),
  showroom: z.string().optional(),
});

export const NavItem = z.strictObject({ id: NonEmpty, label: Localized, target: LinkTarget });

// ---------------------------------------------------------------- images and options

const PixelSize = z.number().int().positive().nullable();

export const ShownRow = z.strictObject({
  role: NonEmpty,
  product: NonEmpty,
  size: z.string().nullable(),
  ref: EntityRef.optional(),
});

export const ImageRef = z
  .strictObject({
    src: PublicPath.nullable(),
    width: PixelSize,
    height: PixelSize,
    alt: Localized,
    caption: Localized.optional(),
    position: z.string().regex(/^[a-z0-9.%\s-]+$/i, { error: "must be a CSS object-position such as 50% 40%" }).optional(),
    rights: z.enum(IMAGE_RIGHTS),
    /** Who cleared the rights, and when; required with, and only with, cleared. */
    rightsSource: NonEmpty.optional(),
    shown: z.array(ShownRow).optional(),
  })
  .superRefine((image, ctx) => {
    if (image.rights === "cleared" && image.rightsSource === undefined) ctx.addIssue({ code: "custom", path: ["rightsSource"], message: "cleared rights name their source" });
    if (image.rights !== "cleared" && image.rightsSource !== undefined) ctx.addIssue({ code: "custom", path: ["rightsSource"], message: "only cleared rights name a source" });
    // Zod runs this even when src itself failed; an invalid src is reported once, by its own check.
    if (image.src === null || !PublicPath.safeParse(image.src).success) return;
    for (const key of ["width", "height"] as const) {
      if (image[key] === null) ctx.addIssue({ code: "custom", path: [key], message: "is required when src is set" });
    }
  });

export const Option = z.strictObject({
  id: LocalId,
  name: Text,
  swatch: z.string().nullable(),
  status: z.enum(OPTION_STATUSES),
  note: Localized.optional(),
  /** What the option belongs to when a list holds several kinds: a door type, or the part of a composition it finishes. */
  group: Localized.optional(),
  /** The colour chart that prints the option, by its id in the collection's `charts` (integrity rule 3). */
  chart: LocalId.optional(),
});

/**
 * A product's finish: an Option that may name the photograph that shows it, by its position in the product's gallery.
 * Whether the position exists is integrity rule 3's; a finish without one shows no photograph.
 *
 * `separate` marks instead an article sold separately that the product takes (a handle, a rosette its maker sells as an
 * article of its own): not a finish of the product, it is drawn as a list of its own on the product's sheet, with its
 * own choice, and nothing that counts, lists, filters or searches a product's finishes reads it (lib/content/resolve/
 * finishes.ts). It names its group, the list it is drawn in; integrity rule 3 holds the rest
 * (lib/content/integrity/separate.ts). Only a product's options take it: a collection's colours are its finishes.
 */
export const ProductOption = Option.extend({
  image: z.number().int().nonnegative().optional(),
  separate: z.literal(true, { error: "is true for an article sold separately, or left out" }).optional(),
}).superRefine((option, ctx) => {
  if (option.separate === true && option.group === undefined) {
    ctx.addIssue({ code: "custom", path: ["group"], message: "an article sold separately names its group: the list the sheet draws it in" });
  }
});

export const Surface = z.strictObject({
  id: LocalId,
  name: NonEmpty,
  desc: Localized.optional(),
  thickness: z.array(Thickness),
});

export const MaterialImage = z.strictObject({ src: PublicPath.nullable(), swatch: z.string().nullable() });

// ---------------------------------------------------------------- specifications and files

export const FormatRow = z.strictObject({
  /**
   * The size as printed; or, where the maker prints it with English words, the printed text in `en` and the same text with
   * those words in Greek in `el` (Impregnati's «width», «length», for one; figures, units and marks unchanged).
   */
  format: Text,
  thickness: Thickness.nullable(),
  codes: z.record(z.string(), z.string().nullable()),
  grip: z.boolean().optional(),
  label: NonEmpty.optional(),
  note: Localized.optional(),
});

export const FormatLegend = z.strictObject({ badge: NonEmpty, meaning: Localized });

export const SpecRow = z.strictObject({ label: Localized, value: Text.nullable() });

export const TechTable = z.strictObject({
  /**
   * Each column's heading: as printed, a plain string; in both languages where the Greek page gives the printed words in
   * Greek («Value required», for one), the figures and names as printed.
   */
  columns: z.array(Text),
  source: Localized,
  rows: z.array(
    z.strictObject({
      label: Localized,
      /**
       * The norm the row is measured by, as printed; "" where the source prints none (a row named by its norm, a declaration,
       * a footnote, a table with no norm column: shown as no norm, published as such); null where the source prints one no
       * one has read into the record (unknown: «[PLACEHOLDER]» in review, never published).
       */
      norm: z.union([NonEmpty, z.literal("")]).nullable(),
      /** Each column's value: as printed; "" where the source prints the cell blank (shown empty); null where no one has read it (unknown). */
      values: z.array(z.union([Text, z.literal("")]).nullable()),
      span: z.boolean().optional(),
    }),
  ),
});

export const Download = z.strictObject({
  label: Text,
  type: z.enum(DOWNLOAD_TYPES),
  sizeBytes: z.number().int().positive().nullable(),
  languages: z.array(NonEmpty),
  source: NonEmpty,
  status: z.enum(DOWNLOAD_STATUSES),
  file: PublicPath.nullable(),
});

export const SetScope = z.strictObject({
  included: z.array(Localized),
  separate: z.array(Localized),
  shown: z.array(Localized),
});

export const EditorialBlock = z.strictObject({
  eyebrow: Localized.optional(),
  title: Localized,
  body: Localized,
  image: ImageRef,
  link: Action.optional(),
});
