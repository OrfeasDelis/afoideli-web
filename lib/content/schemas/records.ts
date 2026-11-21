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
  media: z.strictObject({ card: ImageRef, hero: ImageRef, portraits: ImagePair.optional(), wide: ImageRef.optional() }),
  editorial: EditorialBlock.optional(),
  technical: TechTable.optional(),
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
