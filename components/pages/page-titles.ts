// The document titles of the prototype's pages (round 11, task 1) and, since round 17, their language versions. A tab reads
// «<page name> · <company name>», and Home reads the company name alone: the layout sets the template (siteTitle), every page
// file gives only its name (titleMeta). A page's name is the string its h1 shows, found in the same data the view reads: the
// taxonomy's labels for the category pages (round 17), the view (read by the page file, cleaned here) for the others. A title never
// carries the literal [PLACEHOLDER] marker of seed copy. Every page that exists names its canonical address in its own
// language and its Greek, English and x-default versions (pageMeta), from lib/content/routes.ts; Not found names none.
// Round 17 (R-30): a record's page is described by the record's own text (its seo description, else its summary), and every
// other page by the site record's description (the layout's); no description is written here, and placeholder copy is none.
import type { Metadata } from "next";
import type { Locale } from "@/lib/content/constants";
import { alternatesFor } from "@/lib/content/routes";
import { categoryLabel, isCategory, sanitarySubs, subCategoryLabel } from "./nav";

const PLACEHOLDER = "[PLACEHOLDER]";

/** The site record's title template when it is real copy that places the page's name once («%s · …»), else undefined. */
function ownTemplate(template: string | null | undefined): string | undefined {
  const trimmed = (template ?? "").trim();
  return trimmed.includes(PLACEHOLDER) || trimmed.split("%s").length !== 2 ? undefined : trimmed;
}

/**
 * The layout's title: Home (no title of its own) reads the company name, every other page «name · company», or the site
 * record's own title template once it is written (round 17, R-30).
 */
export function siteTitle(company: string, template?: string | null): { readonly default: string; readonly template: string } {
  return { default: company, template: ownTemplate(template) ?? `%s · ${company}` };
}

/** A name fit for a title: the placeholder marker removed, undefined when nothing is left. */
export function cleanTitle(name: string | null | undefined): string | undefined {
  const cleaned = (name ?? "").replaceAll(PLACEHOLDER, "").trim();
  return cleaned === "" ? undefined : cleaned;
}

/** The page's metadata: its title, or none (the layout's default) when the page has no name. */
export function titleMeta(name: string | null | undefined): Metadata {
  const title = cleanTitle(name);
  return title === undefined ? {} : { title };
}

/**
 * A page's canonical address and its language versions (hreflang), from its Greek path («/brands/kronos»): the canonical
 * is the page's own language, x-default the Greek page. Relative while the site has no SITE_URL; the layout's metadataBase
 * makes them absolute once it has one.
 */
export function alternatesMeta(path: string, locale: Locale): NonNullable<Metadata["alternates"]> {
  const versions = alternatesFor(path);
  return { canonical: versions[locale], languages: { el: versions.el, en: versions.en, "x-default": versions["x-default"] } };
}

/** A description fit for a page: sourced text, trimmed; undefined when it is empty or placeholder copy. */
export function cleanDescription(text: string | null | undefined): string | undefined {
  const trimmed = (text ?? "").trim();
  return trimmed === "" || trimmed.includes(PLACEHOLDER) ? undefined : trimmed;
}

/** The page's description, or none (the layout's, the site's) when it has no text of its own. */
export function descriptionMeta(text: string | null | undefined): Metadata {
  const description = cleanDescription(text);
  return description === undefined ? {} : { description };
}

/** A page that exists: its title (titleMeta), its description when it has one (descriptionMeta) and its language versions (alternatesMeta). */
export function pageMeta(name: string | null | undefined, path: string, locale: Locale, description?: string | null): Metadata {
  return { ...titleMeta(name), ...descriptionMeta(description), alternates: alternatesMeta(path, locale) };
}

export function categoryTitle(id: string, locale: Locale): string | undefined {
  return isCategory(id) ? categoryLabel(id, locale) : undefined;
}

/** A sub page is named by its look or ware first, then its category, so two tabs of one category tell apart. */
function subTitle(categoryId: string, subId: string, locale: Locale): string | undefined {
  const label = subCategoryLabel(categoryId, subId, locale);
  return label === undefined ? undefined : `${label} · ${categoryLabel(categoryId, locale)}`;
}

export function tileSubTitle(subId: string, locale: Locale): string | undefined {
  return subTitle("tiles", subId, locale);
}

export function sanitarySubTitle(subId: string, locale: Locale): string | undefined {
  return sanitarySubs().includes(subId) ? subTitle("sanitary", subId, locale) : undefined;
}

/** A natural material's page (round 17, wave 6): «Φυσικό terrazzo · Φυσικά υλικά». */
export function naturalMaterialSubTitle(subId: string, locale: Locale): string | undefined {
  return subTitle("natural-materials", subId, locale);
}
