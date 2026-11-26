// `Site` is stored in two files (site/settings.json holds every key but `navigation`, site/navigation.json holds
// `navigation`), beside the redirects (site/redirects.json, which proxy.ts applies), the search's synonyms
// (site/synonyms.json) and the categories (taxonomy/categories.json).
import { z } from "zod";
import { PRIVACY_MARKER, STATUSES } from "../constants.ts";
import { HttpUrl, ImageRef, LocalId, Localized, NavItem, NonEmpty, Source } from "./shared.ts";

const occurrences = (text: string, part: string): number => text.split(part).length - 1;

/**
 * The enquiry forms' consent sentence, in both languages: content, since it states how the business uses a visitor's
 * details. Each language writes PRIVACY_MARKER once, where the link to the Privacy page goes.
 */
const ConsentSentence = Localized.refine((line) => NonEmpty.safeParse(line.el).success && NonEmpty.safeParse(line.en).success, {
  error: "must hold the consent sentence in both languages",
}).refine((line) => occurrences(line.el, PRIVACY_MARKER) === 1 && occurrences(line.en, PRIVACY_MARKER) === 1, {
  error: `must write ${PRIVACY_MARKER} once in each language, where the link to the Privacy page goes`,
});

export const SiteSettingsSchema = z.strictObject({
  status: z.enum(STATUSES),
  sources: z.array(Source),
  company: z.strictObject({
    name: Localized,
    since: z.number().int().positive().nullable(),
    email: z.email({ error: "must be an email address" }),
    web: NonEmpty,
    vat: z.string().nullable(),
    gemi: z.string().nullable(),
  }),
  footer: z.strictObject({ line: Localized, social: z.array(z.strictObject({ label: NonEmpty, url: HttpUrl })) }),
  assist: z.strictObject({ title: Localized, body: Localized }),
  enquiry: z.strictObject({ consent: ConsentSentence }),
  seo: z.strictObject({ titleTemplate: Localized, description: Localized, image: ImageRef.nullable() }),
});

export const SiteNavigationSchema = z.strictObject({
  header: z.array(NavItem),
  footer: z.array(z.strictObject({ title: Localized, items: z.array(NavItem) })),
});

/**
 * A path on this site: one leading slash and not two, no backslash, whitespace or control character. A URL parser reads
 * "//host", "/\host" and "/<tab>/host" as another host, so a redirect to any of them would leave the site.
 */
const SitePath = z.string().regex(/^\/(?![/\\])[^\s\\\p{Cc}]*$/u, { error: "must be a path on this site, beginning with one / and holding no \\ or space" });

export const RedirectSchema = z.strictObject({ from: SitePath, to: SitePath });
export const RedirectsSchema = z.array(RedirectSchema);

/**
 * The search's synonyms, a short list the owner edits: content/site/synonyms.json, for each language a list of groups of
 * words that find one another. A word is one word in lower case, letters and figures, a hyphen inside allowed; a group
 * holds two to twelve. That each group leads to something the site holds, and that a word belongs to one group, is the
 * integrity pass's (integrity/synonyms.ts).
 */
const SynonymWord = z
  .string()
  .max(40)
  .regex(/^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u, { error: "must be one word: letters and figures, a hyphen inside allowed, no space" })
  .refine((word) => word === word.toLowerCase(), { error: "must be written in lower case" });
const SynonymGroup = z.array(SynonymWord).min(2, { error: "a group holds at least two words" }).max(12);
export const SynonymsSchema = z.strictObject({
  /** A line for whoever edits the file: what it is for and its rule. Never shown. */
  note: z.string().max(1000).optional(),
  el: z.array(SynonymGroup).max(200),
  en: z.array(SynonymGroup).max(200),
});

/** A category: its `label` in both languages, and `proposed` for a label the owner has not confirmed. */
export const CategorySchema = z.strictObject({
  id: LocalId,
  label: Localized,
  proposed: z.boolean().optional(),
  subs: z.array(z.strictObject({ id: LocalId, label: Localized, proposed: z.boolean().optional() })),
});
export const CategoriesSchema = z.array(CategorySchema);
