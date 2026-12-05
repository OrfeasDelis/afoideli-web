// The records from which the end-to-end tests derive their pages, so that a test names no collection, brand or product
// in its expectations as the catalogue grows to hundreds of collections. Read from content/ as the site stores them, with
// only the fields a test needs, so that a new record joins every test that concerns it. No colour or font literal
// appears in this file: npm run verify scans it.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as z from "zod";
import { joinUnits } from "../../lib/format.ts";

const CONTENT = fileURLToPath(new URL("../../content/", import.meta.url));

/** What a test reads of a collection record. */
const Collection = z.object({
  slug: z.string(),
  category: z.string().nullable().optional(),
  technical: z.unknown().optional(),
  charts: z.array(z.object({ id: z.string() })).optional(),
});

const Slugged = z.object({ slug: z.string() });

const Category = z.object({ id: z.string() });

function recordsOf<T>(folder: string, schema: z.ZodType<T>): readonly T[] {
  const dir = `${CONTENT}${folder}/`;
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => schema.parse(JSON.parse(readFileSync(`${dir}${name}`, "utf8"))));
}

/** Every collection record's slug, category, and whether it holds a technical table or colour charts. */
export function collectionRecords(): readonly z.infer<typeof Collection>[] {
  return recordsOf("collections", Collection);
}

/** The collection pages whose record holds a technical table (shown in the closed «Τεχνικά χαρακτηριστικά» disclosure). */
export function collectionsWithTechnical(): readonly string[] {
  return collectionRecords()
    .filter((record) => record.technical !== undefined && record.technical !== null)
    .map((record) => `/collections/${record.slug}`);
}

/** The collection pages whose record holds colour charts. */
export function collectionsWithCharts(): readonly string[] {
  return collectionRecords()
    .filter((record) => (record.charts ?? []).length > 0)
    .map((record) => `/collections/${record.slug}`);
}

/**
 * One collection page of each category that holds more than one collection, its first record's: a page whose foot
 * offers the other collections of its category, up to four, as every page of that category does. Between them the
 * pages show each number of similar collections the records give.
 */
export function onePagePerSharedCategory(): readonly string[] {
  const records = collectionRecords();
  const categories = [...new Set(records.flatMap((record) => (typeof record.category === "string" ? [record.category] : [])))];
  return categories.flatMap((category) => {
    const members = records.filter((record) => record.category === category);
    return members.length > 1 && members[0] !== undefined ? [`/collections/${members[0].slug}`] : [];
  });
}

/** What a test reads of a product record. */
const Product = z.object({ slug: z.string(), technical: z.unknown().optional() });

/** The product pages whose record holds a technical table (shown in the sheet's closed disclosure). */
export function productsWithTechnical(): readonly string[] {
  return recordsOf("products", Product)
    .filter((record) => record.technical !== undefined && record.technical !== null)
    .map((record) => `/products/${record.slug}`);
}

/** Every product page. */
export function productPages(): readonly string[] {
  return recordsOf("products", Slugged).map((record) => `/products/${record.slug}`);
}

/** What a test reads of a product's options: each one's Greek name, state and group, and whether it is sold separately. */
const OptionRecord = z.object({
  name: z.union([z.string(), z.object({ el: z.string() })]),
  swatch: z.string().nullable(),
  status: z.string(),
  group: z.object({ el: z.string() }).optional(),
  separate: z.literal(true).optional(),
});
const ProductOptions = z.object({
  slug: z.string(),
  category: z.string().nullable().optional(),
  collection: z.string().nullable(),
  media: z.object({ card: z.object({ src: z.string().nullable() }) }),
  finishes: z.array(OptionRecord),
});
const CollectionId = z.object({ id: z.string(), slug: z.string() });

type OptionOf = z.infer<typeof OptionRecord>;

/**
 * A record's words as the page shows them, for comparing with the page's text: the page joins a figure to its unit with
 * a non-breaking space (joinUnits, lib/format.ts), and any run of white space reads as one space, so a record's words and
 * the page's agree whatever the typesetting does to them (a name such as «Λαβή 120 mm», a maker's sentence such as «…ο
 * κωδικός F1420_ _»). A test passes the page's text through it too.
 */
export function shown(text: string): string {
  return joinUnits(text).replace(/\s+/gu, " ").trim();
}

const greek = (option: OptionOf): string => shown(typeof option.name === "string" ? option.name : option.name.el);

/** A product whose record takes articles sold separately (a handle, a rosette: a finish option with separate: true). */
export interface SeparateCase {
  readonly page: string;
  readonly slug: string;
  /** Its collection's page, or null for a product of none. */
  readonly collectionPage: string | null;
  /** Its category's listing, or null for a product filed under none. */
  readonly listing: string | null;
  /** Whether its card has a photograph: a cell without one is a line of its name, with no finishes. */
  readonly photographed: boolean;
  /** Its own documented finishes, as its cards take them: Greek names as shown, and whether each has a material image. */
  readonly own: readonly { readonly name: string; readonly swatch: boolean }[];
  /** Its groups of articles sold separately, in order: the legend and each article's Greek name, as shown, and state. */
  readonly groups: readonly { readonly legend: string; readonly articles: readonly { readonly name: string; readonly status: string }[] }[];
  /** The Greek names of its articles, as shown, that no product of its category has for a finish of its own. */
  readonly articlesOnly: readonly string[];
}

/** The product pages whose record takes articles sold separately, each with what a test checks of it; none yet is []. */
export function productsWithSeparateOptions(): readonly SeparateCase[] {
  const products = recordsOf("products", ProductOptions);
  const collections = new Map(recordsOf("collections", CollectionId).map((record) => [record.id, record.slug]));
  return products
    .filter((record) => record.finishes.some((option) => option.separate === true))
    .map((record) => {
      const articles = record.finishes.filter((option) => option.separate === true);
      const legendOf = (option: OptionOf): string => shown(option.group?.el ?? "");
      const legends = [...new Set(articles.map(legendOf))];
      const ownNames = new Set(
        products.filter((other) => other.category === record.category).flatMap((other) => other.finishes.filter((option) => option.separate !== true).map(greek)),
      );
      const collection = record.collection === null ? undefined : collections.get(record.collection);
      return {
        page: `/products/${record.slug}`,
        slug: record.slug,
        collectionPage: collection === undefined ? null : `/collections/${collection}`,
        listing: typeof record.category === "string" ? `/categories/${record.category}` : null,
        photographed: record.media.card.src !== null,
        own: record.finishes.filter((option) => option.separate !== true && option.status === "documented").map((option) => ({ name: greek(option), swatch: option.swatch !== null })),
        groups: legends.map((legend) => ({
          legend,
          articles: articles.filter((option) => legendOf(option) === legend).map((option) => ({ name: greek(option), status: option.status })),
        })),
        articlesOnly: [...new Set(articles.map(greek))].filter((name) => !ownNames.has(name)),
      };
    });
}

/** Every showroom's page. */
export function showroomPages(): readonly string[] {
  return recordsOf("showrooms", Slugged).map((record) => `/showrooms/${record.slug}`);
}

/** Every main category of the taxonomy, by id, in its order. */
export function categoryIds(): readonly string[] {
  const parsed = z.array(Category).parse(JSON.parse(readFileSync(`${CONTENT}taxonomy/categories.json`, "utf8")));
  return parsed.map((category) => category.id);
}
