// The taxonomy (content/taxonomy/categories.json): the categories and sub-categories that every listing, menu, trail and
// title names, with their labels in the page's language. They come from content, not from a list in code, so a category
// the file adds has its page and its place in the lists with no code. It is synchronous, so that a trail or a page title
// can name a category where no await is possible, and it reads each content folder once per server process, as the JSON
// adapter reads the rest of content/: a change published to the folder shows from the next process, like every other
// record. It imports nothing marked server-only, so the pure navigation modules that the templates share can read it. A
// record names a category by its id; the integrity pass checks that every id a record names is in this file
// (integrity/references.ts).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as z from "zod";
import type { Locale } from "./constants.ts";
import { deepFreeze } from "./freeze.ts";
import { CategoriesSchema } from "./schemas/site.ts";

/** A sub-category in the page's language. `proposed` marks a label the owner has not confirmed. */
export interface SubCategoryLabel {
  readonly id: string;
  readonly label: string;
  readonly proposed: boolean;
}

/** A category in the page's language, with its sub-categories in the file's order. */
export interface CategoryLabel {
  readonly id: string;
  readonly label: string;
  readonly proposed: boolean;
  readonly subs: readonly SubCategoryLabel[];
}

type Categories = z.output<typeof CategoriesSchema>;

const FILE = join("taxonomy", "categories.json");

/** The parsed file of each content folder read so far. */
const read = new Map<string, Categories>();

function load(contentDir: string): Categories {
  const known = read.get(contentDir);
  if (known !== undefined) return known;
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(join(contentDir, FILE), "utf8"));
  } catch (error) {
    throw new Error(`content: ${FILE.split("\\").join("/")} cannot be read: ${(error as Error).message}`);
  }
  const parsed = CategoriesSchema.safeParse(json);
  if (!parsed.success) throw new Error(`content: ${FILE.split("\\").join("/")} fails its schema:\n${z.prettifyError(parsed.error)}`);
  const categories = deepFreeze(parsed.data) as Categories;
  read.set(contentDir, categories);
  return categories;
}

/** The labels of each content folder in each language mapped so far: mapped once, as the file is read once. */
const labelled = new Map<string, readonly CategoryLabel[]>();

/** The categories of a content folder in the page's language, in the file's order; frozen, and the same list on every call. */
export function taxonomyIn(contentDir: string, locale: Locale): readonly CategoryLabel[] {
  const key = `${locale} ${contentDir}`;
  const known = labelled.get(key);
  if (known !== undefined) return known;
  const categories = deepFreeze(
    load(contentDir).map((category) => ({
      id: category.id,
      label: category.label[locale],
      proposed: category.proposed === true,
      subs: category.subs.map((sub) => ({ id: sub.id, label: sub.label[locale], proposed: sub.proposed === true })),
    })),
  );
  labelled.set(key, categories);
  return categories;
}

/** One category of a content folder in the page's language, or undefined when the file holds none with that id. */
export function categoryIn(contentDir: string, id: string, locale: Locale): CategoryLabel | undefined {
  return taxonomyIn(contentDir, locale).find((category) => category.id === id);
}

/** The site's own content folder: content/ under the working folder, as lib/content/index.ts reads it. */
export function siteContentDir(): string {
  return join(process.cwd(), "content");
}

/** The site's categories in the page's language (content/ under the working folder). */
export function taxonomy(locale: Locale): readonly CategoryLabel[] {
  return taxonomyIn(siteContentDir(), locale);
}

/** One of the site's categories in the page's language, or undefined. */
export function category(id: string, locale: Locale): CategoryLabel | undefined {
  return categoryIn(siteContentDir(), id, locale);
}
