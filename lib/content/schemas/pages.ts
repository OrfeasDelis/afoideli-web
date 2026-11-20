// The page records of SITE_PLAN.md 2.6: fixed keys, not a page builder. The file name selects the schema
// (pages/home.json is a HomePage); the five index pages are PageBase alone, their items coming from records.
import { z } from "zod";
import { STATUSES } from "../constants.ts";
import { Action, EditorialBlock, EnquiryType, ImageRef, LinkTarget, Localized, SpecRow, Source } from "./shared.ts";

const pageShape = {
  status: z.enum(STATUSES),
  sources: z.array(Source),
  flags: z.array(z.string()).optional(),
  title: Localized,
  intro: Localized.optional(),
  seo: z.strictObject({ title: Localized, description: Localized }),
};

const Tile = z.strictObject({ label: Localized, caption: Localized, image: ImageRef, target: LinkTarget });

/** On Home, `title` is the centred statement (3.3). The feature's subject is one collection or product (3.3, Home 5). */
export const HomePageSchema = z.strictObject({
  key: z.literal("home"),
  ...pageShape,
  opener: z.strictObject({ image: ImageRef, caption: Localized, link: Action.optional() }),
  lead: Localized.optional(),
  actions: z.strictObject({ primary: Action, secondary: Action }),
  tiles: z.strictObject({ title: Localized, link: Action.optional(), items: z.array(Tile).length(5) }),
  collections: z.strictObject({ title: Localized, items: z.array(z.string()) }),
  feature: z.strictObject({
    title: Localized,
    subject: z.strictObject({ type: z.enum(["collection", "product"]), id: z.string() }),
    image: ImageRef,
    caption: Localized,
  }),
  showrooms: z.strictObject({ title: Localized }),
});

export const AboutPageSchema = z.strictObject({
  key: z.literal("about"),
  ...pageShape,
  opener: ImageRef.optional(),
  blocks: z.array(EditorialBlock),
  facts: z.array(SpecRow),
});

export const ContactPageSchema = z.strictObject({
  key: z.literal("contact"),
  ...pageShape,
  enquiry: z.strictObject({ defaultType: EnquiryType }),
});

/**
 * The Privacy page (round 17, R-34 and R-35): the owner's privacy notice, as sections of a heading and paragraphs, in both
 * languages. It shows, and the consent line and the footer link to it, only once it holds a section; until the owner
 * supplies the notice it holds none.
 */
export const PrivacyPageSchema = z.strictObject({
  key: z.literal("privacy"),
  ...pageShape,
  sections: z.array(z.strictObject({ title: Localized, paragraphs: z.array(Localized).min(1) })),
});

/** The pages whose record is PageBase alone: their items come from records (SITE_PLAN.md 2.6). */
export const INDEX_PAGE_KEYS = ["brands", "collections", "products", "moodboard", "showrooms"] as const;

export const PageBaseSchema = z.strictObject({ key: z.enum(INDEX_PAGE_KEYS), ...pageShape });
