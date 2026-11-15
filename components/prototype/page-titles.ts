// The document titles of the prototype's pages (round 11, task 1). A tab reads «<page name> · <company name>», and Home reads
// the company name alone: the layout sets the template (siteTitle), every page file gives only its name (titleMeta), so the
// page files stay thin. A page's name is the string its h1 shows, found in the same data the view reads: the demo dataset
// for the pages built from it, the content record (read by the page file, cleaned here) for the others. A title never
// carries the literal [PLACEHOLDER] marker of seed copy. No descriptions: there is no approved copy for them.
import type { Metadata } from "next";
import { demo } from "@/components/ds-preview/demo/data";
import { categoryLabel, CATEGORY_IDS, cleanLabel, SANITARY_SUBS } from "./nav";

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

/** The draft product page's name (round 13, task C): the product's, marked as the draft, so its tab tells apart from the current page's. */
export function draftTitle(name: string | null | undefined): string | undefined {
  const title = cleanTitle(name);
  return title === undefined ? undefined : `${title} (πρόχειρο)`;
}

export function categoryTitle(id: string): string | undefined {
  return (CATEGORY_IDS as readonly string[]).includes(id) ? categoryLabel(id) : undefined;
}

/** A demo brand's name (Kronos, Florim); the brands of content records are read from their record. */
export function brandTitle(id: string): string | undefined {
  const brands: Readonly<Record<string, { readonly name: string } | undefined>> = demo.brands;
  return brands[id]?.name;
}

export function collectionTitle(id: string): string | undefined {
  return demo.collections.find((collection) => collection.id === id)?.name;
}

export function modelTitle(id: string): string | undefined {
  return demo.models.find((model) => model.id === id)?.name;
}

/** A decor's name (Vestige, Trace Mix), as its page's h1 shows it. */
export function decorTitle(id: string): string | undefined {
  return demo.collections.flatMap((collection) => collection.decors ?? []).find((decor) => decor.id === id)?.name;
}

/** The kitchen programme's name, as its page's h1 shows it. */
export const KITCHEN_TITLE: string = demo.kitchen.name;

/** A sub page is named by its look or ware first, then its category, so two tabs of one category tell apart. */
function subTitle(categoryId: string, subId: string): string | undefined {
  const category = demo.categories.find((candidate) => candidate.id === categoryId);
  const sub = category?.subs.find((candidate) => candidate.id === subId);
  return category === undefined || sub === undefined ? undefined : `${cleanLabel(sub.el)} · ${category.el}`;
}

export function tileSubTitle(subId: string): string | undefined {
  return subTitle("tiles", subId);
}

export function sanitarySubTitle(subId: string): string | undefined {
  return (SANITARY_SUBS as readonly string[]).includes(subId) ? subTitle("sanitary", subId) : undefined;
}
