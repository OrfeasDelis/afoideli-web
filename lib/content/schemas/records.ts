// The record types of SITE_PLAN.md 2.3 to 2.6: one file per record, both languages inside.
import { z } from "zod";
import { APPLICATIONS, FORMAT_GROUPS, IMAGE_MODES, PRODUCT_USES } from "../constants.ts";
import {
  Download,
  EditorialBlock,
  EnquiryType,
  EntityRef,
  FormatLegend,
  FormatRow,
  HttpUrl,
  ImageRef,
  LocalId,
  Localized,
  MaterialImage,
  Thickness,
  NonEmpty,
  Option,
  ProductOption,
  SetScope,
  SpecRow,
  Surface,
  TechTable,
  metaShape,
} from "./shared.ts";

const Enquiry = z.strictObject({ types: z.array(EnquiryType) });
const ImagePair = z.tuple([ImageRef, ImageRef]);

/** SITE_PLAN.md 2.3. */
export const BrandSchema = z.strictObject({
  ...metaShape,
  name: NonEmpty,
  legal: NonEmpty.optional(),
  website: HttpUrl.optional(),
  summary: Localized,
  body: z.array(Localized).optional(),
  editorial: EditorialBlock.optional(),
  media: z.strictObject({ card: ImageRef.optional(), hero: ImageRef.optional() }).optional(),
  /**
   * The maker's mark as its file in public/brands/ draws it (round 17, wave 9; the owner's «Move it into the brand's
   * record»): `onInk` false where the mark cannot stand in paper on an ink ground, its lettering cut out of a ground of its
   * own (white letters in a red square, which drawn in one colour is a solid block); Home's ink band then writes the
   * brand's name. Left out where the mark can.
   */
  logo: z.strictObject({ onInk: z.boolean() }).optional(),
});

/**
 * Round 17, wave 5 (Antonio Lupi Street): configurations as a sheet prints them, one row per configuration, each cell the
 * printed value (null where the row prints none), in the columns named; `complete` false says rows are still unread, and
 * the note says which. Round 17, wave 8 (the owner's «Yes, the same rule» for Street's «prof.»): a cell is text, as
 * printed in one string, or in both languages where the Greek page gives the printed words in Greek, figures and codes as
 * printed, the English the printed text.
 */
export const ConfigurationTable = z
  .strictObject({
    source: Localized,
    complete: z.boolean(),
    note: Localized.optional(),
    columns: z.array(z.strictObject({ key: NonEmpty, label: Localized })).min(1),
    rows: z.array(z.strictObject({ cells: z.record(z.string(), z.union([NonEmpty, z.strictObject({ el: NonEmpty, en: NonEmpty })]).nullable()) })),
  })
  .superRefine((table, ctx) => {
    if (!table.complete && table.note === undefined) ctx.addIssue({ code: "custom", path: ["note"], message: "a table that is not complete says why" });
  });

/**
 * Round 17, wave 5 (Antonio Lupi Collage): model codes a maker prints only in photograph captions, each as printed with the
 * photographs whose caption names it (empty frames while they are not on file), and the builds its sheet prints.
 */
export const CodeList = z.strictObject({
  source: Localized,
  note: Localized.optional(),
  codes: z.array(z.strictObject({ code: NonEmpty, photos: z.array(ImageRef) })),
  builds: z.array(z.strictObject({ name: Localized, facts: z.array(Localized) })),
});

/**
 * Round 17, wave 6 (Zebis Smile; the owner's answer of 22 November, «Show them as a captioned row of pictures»): a colour
 * chart the maker prints as a picture, its printed heading the picture's caption; an option printed on it names it
 * (Option.chart). A chart is shown whole, so it needs its file and its caption.
 */
export const ColourChart = z.strictObject({ id: LocalId, image: ImageRef }).superRefine((chart, ctx) => {
  if (chart.image.src === null) ctx.addIssue({ code: "custom", path: ["image", "src"], message: "a chart is shown whole: it needs its file" });
  if (chart.image.caption === undefined) ctx.addIssue({ code: "custom", path: ["image", "caption"], message: "a chart is captioned with its printed heading" });
});

/** SITE_PLAN.md 2.4. `formats` and `material` are keyed by surface id, or "_" when there are no surfaces. */
export const CollectionSchema = z.strictObject({
  ...metaShape,
  name: NonEmpty,
  brand: z.string(),
  category: z.string().nullable().optional(),
  sub: z.string().nullable().optional(),
  summary: Localized,
  intro: Localized,
  facts: z.array(Localized),
  keyFacts: z.array(SpecRow),
  colours: z.array(Option),
  surfaces: z.array(Surface),
  formats: z.record(z.string(), z.array(FormatRow)),
  formatLegend: z.array(FormatLegend),
  material: z.record(z.string(), z.record(z.string(), MaterialImage)),
  applications: z.array(z.enum(APPLICATIONS)),
  thickness: z.array(Thickness),
  formatGroups: z.array(z.enum(FORMAT_GROUPS)),
  /**
   * The card; the hero, which a record leaves out where its source prints no opening photograph (round 17, wave 6: Euval
   * Matheria, a natural material that opens on its name); the portraits and the wide photograph, where they exist.
   */
  media: z.strictObject({ card: ImageRef, hero: ImageRef.optional(), portraits: ImagePair.optional(), wide: ImageRef.optional() }),
  editorial: EditorialBlock.optional(),
  technical: TechTable.optional(),
  configurations: ConfigurationTable.optional(),
  codes: CodeList.optional(),
  charts: z.array(ColourChart).min(1, { error: "holds at least one chart, or is left out" }).optional(),
  downloads: z.array(Download),
  enquiry: Enquiry,
});

/**
 * SITE_PLAN.md 2.5, the design system's Model. `related` names products only: the section renders `ModelCard`s
 * ("related products", 2.5 and 3.3).
 */
export const ProductSchema = z.strictObject({
  ...metaShape,
  name: NonEmpty,
  brand: z.string(),
  collection: z.string().nullable(),
  category: z.string().nullable().optional(),
  type: Localized,
  /** One sentence the maker prints; null when it prints none, and the record's `unknown` says so (S-03). */
  summary: Localized.nullable(),
  /** The uses the maker's type line names (S-04), each once; absent when the record lists none. */
  use: z
    .array(z.enum(PRODUCT_USES))
    .min(1, { error: "lists at least one use, or is left out" })
    .refine((uses) => new Set(uses).size === uses.length, { error: "lists each use once" })
    .optional(),
  features: z.array(Localized).optional(),
  /**
   * The name of each part of a combined finish («Crystal clear / Chrome»: glass, handle), in the parts' order (q-axis-names),
   * as the maker's text says what each part is; absent when no source names them, and the sheet then says «Επιλογή n».
   */
  finishParts: z.array(Localized).min(2, { error: "names two parts or more" }).optional(),
  formats: z.array(FormatRow),
  formatLegend: z.array(FormatLegend),
  finishes: z.array(ProductOption),
  keyFacts: z.array(SpecRow),
  /**
   * The facts its card states (round 17, wave 6): those of its key facts that tell it from its collection's other products
   * (a wall panel's finish thickness and mill spacing), each «label: value» in both languages; absent where none does.
   */
  cardFacts: z.array(Localized).min(1).optional(),
  technical: TechTable.optional(),
  scope: SetScope.optional(),
  downloads: z.array(Download),
  enquiry: Enquiry,
  gallery: z.array(ImageRef),
  media: z.strictObject({ card: ImageRef, pair: ImagePair.optional(), wide: ImageRef.optional() }),
  detail: z.strictObject({ statement: Localized, body: Localized, image: ImageRef }).optional(),
  statement: Localized.optional(),
  imageMode: z.enum(IMAGE_MODES),
  related: z.array(z.strictObject({ type: z.literal("product"), id: z.string() })).optional(),
});

/** SITE_PLAN.md 2.6. */
export const ShowroomSchema = z.strictObject({
  ...metaShape,
  name: Localized,
  address: z.strictObject({ el: z.array(NonEmpty), en: z.array(NonEmpty) }),
  phones: z.array(NonEmpty),
  email: z.email({ error: "must be an email address" }),
  hours: z.array(z.strictObject({ days: Localized, daysShort: Localized.optional(), time: Localized })),
  maps: HttpUrl,
  geo: z.strictObject({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).nullable(),
  intro: Localized.optional(),
  description: z.array(Localized).optional(),
  media: z.strictObject({
    card: ImageRef.optional(),
    hero: ImageRef.optional(),
    portraits: ImagePair.optional(),
    wide: ImageRef.optional(),
  }),
});

/** SITE_PLAN.md 2.6. */
export const MoodboardStorySchema = z.strictObject({
  ...metaShape,
  eyebrow: Localized.optional(),
  title: Localized,
  body: Localized,
  image: ImageRef,
  wide: ImageRef.optional(),
  related: z.array(EntityRef),
  credits: z.array(z.strictObject({ role: Localized, name: NonEmpty })).optional(),
});
