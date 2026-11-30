// The records from which the end-to-end tests derive their pages, so that a test names no collection, brand or product
// in its expectations as the catalogue grows to hundreds of collections. Read from content/ as the site stores them, with
// only the fields a test needs, so that a new record joins every test that concerns it. No colour or font literal
// appears in this file: npm run verify scans it.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as z from "zod";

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

/** Every showroom's page. */
export function showroomPages(): readonly string[] {
  return recordsOf("showrooms", Slugged).map((record) => `/showrooms/${record.slug}`);
}

/** Every main category of the taxonomy, by id, in its order. */
export function categoryIds(): readonly string[] {
  const parsed = z.array(Category).parse(JSON.parse(readFileSync(`${CONTENT}taxonomy/categories.json`, "utf8")));
  return parsed.map((category) => category.id);
}
