// The document titles of the prototype's pages (round 11, task 1) and, since round 17, their language versions. A tab reads
// «<page name> · <company name>», and Home reads the company name alone: the layout sets the template (siteTitle), every page
// file gives only its name (titleMeta). A page's name is the string its h1 shows, found in the same data the view reads: the
// demo dataset for the pages built from it, the view (read by the page file, cleaned here) for the others. A title never
// carries the literal [PLACEHOLDER] marker of seed copy. No descriptions: there is no approved copy for them. Every page that
// exists names its canonical address in its own language and its Greek, English and x-default versions (pageMeta), from
// lib/content/routes.ts; Not found names none.
import type { Metadata } from "next";
import { demo } from "@/components/ds-preview/demo/data";
import type { Locale } from "@/lib/content/constants";
import { alternatesFor } from "@/lib/content/routes";
import { categoryLabel, CATEGORY_IDS, SANITARY_SUBS, subCategoryLabel } from "./nav";

const PLACEHOLDER = "[PLACEHOLDER]";

/** The layout's title: Home (no title of its own) reads the company name, every other page «name · company». */
export function siteTitle(company: string): { readonly default: string; readonly template: string } {
  return { default: company, template: `%s · ${company}` };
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

/** A page that exists: its title (titleMeta) and its language versions (alternatesMeta). */
export function pageMeta(name: string | null | undefined, path: string, locale: Locale): Metadata {
  return { ...titleMeta(name), alternates: alternatesMeta(path, locale) };
}

export function categoryTitle(id: string, locale: Locale): string | undefined {
  return (CATEGORY_IDS as readonly string[]).includes(id) ? categoryLabel(id, locale) : undefined;
}

/** A demo brand's name (Kronos, Florim); the brands of content records are read from their record. */
export function brandTitle(id: string): string | undefined {
  const brands: Readonly<Record<string, { readonly name: string } | undefined>> = demo.brands;
  return brands[id]?.name;
}

export function collectionTitle(id: string): string | undefined {
  return demo.collections.find((collection) => collection.id === id)?.name;
}

/** The kitchen programme's name, as its page's h1 shows it. */
export const KITCHEN_TITLE: string = demo.kitchen.name;

/** A sub page is named by its look or ware first, then its category, so two tabs of one category tell apart. */
function subTitle(categoryId: string, subId: string, locale: Locale): string | undefined {
  const label = subCategoryLabel(categoryId, subId, locale);
  return label === undefined ? undefined : `${label} · ${categoryLabel(categoryId, locale)}`;
}

export function tileSubTitle(subId: string, locale: Locale): string | undefined {
  return subTitle("tiles", subId, locale);
}

export function sanitarySubTitle(subId: string, locale: Locale): string | undefined {
  return (SANITARY_SUBS as readonly string[]).includes(subId) ? subTitle("sanitary", subId, locale) : undefined;
}
