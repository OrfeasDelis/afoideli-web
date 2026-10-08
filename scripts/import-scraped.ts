// Turns a scraped supplier collection (scraping/<BRAND>/<COLLECTION>/records/, in the collection format of
// scraping/schemas) into the site's own records and pictures:
//   content/brands/<brand>.json, content/collections/<collection>.json, content/products/<product>.json
//   public/media/<brand>/...   webp copies of the pictures those records name (product photographs fitted inside 1200 px,
//                              finish swatches 300 px square, the collection's card and hero cropped), as in public/media/zucchetti
// The mapping is scripts/lib/scraped/map-record.ts (pure, tested); the Greek wording of each supplier is its own module in
// scripts/lib/scraped/. Every record is written in review with image rights "review"; `flags` and `unknown` are carried over.
// The output is deterministic: a rerun rewrites the same files, and removes the product records and pictures of an article
// the supplier folder no longer holds. The scraped images and PDFs are git-ignored review material; only what is
// written to public/media is copied, and downloads are held as requests with no file.
//
// Usage: node scripts/import-scraped.ts FANTINI/NOSTROMO     (npm run import:scraped -- FANTINI/NOSTROMO)
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { BrandSchema, CollectionSchema, ProductSchema } from "../lib/content/schemas/records.ts";
import { FANTINI_NOSTROMO } from "./lib/scraped/fantini-nostromo.ts";
import { SCAVOLINI_POETICA } from "./lib/scraped/scavolini-poetica.ts";
import { shownColours } from "./lib/scraped/colours.ts";
import { mapBrand, mapCollection, mapProduct } from "./lib/scraped/map-record.ts";
import { planMedia } from "./lib/scraped/media-plan.ts";
import type { MediaJob } from "./lib/scraped/media-plan.ts";
import { fitInside, staleSlugs } from "./lib/scraped/translate.ts";
import { swatchPath } from "./lib/scraped/paths.ts";
import type { MapContext, ScrapedBrand, ScrapedCollection, ScrapedProduct, SpecLabels, SupplierCopy } from "./lib/scraped/types.ts";

export const ROOT = join(import.meta.dirname, "..");
const WEBP_QUALITY = 82;

/** The supplier folders this importer has Greek wording for, by their path under scraping/. */
const SUPPLIERS: Readonly<Record<string, SupplierCopy>> = { "FANTINI/NOSTROMO": FANTINI_NOSTROMO, "SCAVOLINI/POETICA": SCAVOLINI_POETICA };

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const jsonFiles = (dir: string): string[] => readdirSync(dir).filter((name) => name.endsWith(".json")).sort();
const writeJson = (path: string, value: unknown): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};

/** The spec labels of a category, from scraping/schemas/categories.json, in the order the schema lists them. */
function specLabels(category: string): SpecLabels {
  const categories = readJson<{ id: string; specs: { key: string; el: string; en: string }[] }[]>(join(ROOT, "scraping", "schemas", "categories.json"));
  const found = categories.find((entry) => entry.id === category);
  if (found === undefined) throw new Error(`Import: scraping/schemas/categories.json has no category "${category}"`);
  return Object.fromEntries(found.specs.map((spec) => [spec.key, { el: spec.el, en: spec.en }]));
}

/** The swatch path of each supplier colour code that the collection shows a picture for. */
function swatchesByCode(collection: ScrapedCollection, copy: SupplierCopy): ReadonlyMap<string, string> {
  const withPicture = shownColours(collection.colours, copy).filter((finish) => finish.swatchFile !== null && finish.optionCode !== null);
  return new Map(withPicture.map((finish) => [finish.optionCode ?? "", swatchPath(collection.brand, finish)]));
}

/**
 * The size a photograph is written at when it is fitted inside a square box: the one the records name (fitInside), asked of
 * sharp as an exact size, since sharp's own rounding of the shorter side can differ by a pixel and the check compares them.
 */
async function insideSize(from: string, max: number): Promise<{ width: number; height: number; fit: "fill" }> {
  const { width = 0, height = 0, orientation = 1 } = await sharp(from).metadata();
  const upright = orientation >= 5 ? { width: height, height: width } : { width, height };
  return { ...fitInside(upright.width, upright.height, max), fit: "fill" };
}

async function convert(job: MediaJob, supplierDir: string): Promise<void> {
  const from = join(supplierDir, job.from);
  if (!existsSync(from)) throw new Error(`Import: the picture ${job.from} is not in ${supplierDir}`);
  const to = join(ROOT, "public", job.to);
  mkdirSync(dirname(to), { recursive: true });
  const resize = job.fit === "inside" ? await insideSize(from, job.width) : { width: job.width, height: job.height, fit: "cover" as const, position: job.position ?? "centre" };
  await sharp(from).rotate().resize(resize).webp({ quality: WEBP_QUALITY }).toFile(to);
}

export interface ImportResult {
  readonly products: number;
  readonly pictures: number;
  readonly flagged: readonly string[];
  readonly removed: readonly string[];
}

export async function importSupplier(path: string): Promise<ImportResult> {
  const copy = SUPPLIERS[path];
  if (copy === undefined) throw new Error(`Import: no wording for ${path}; known: ${Object.keys(SUPPLIERS).join(", ")}`);
  const supplierDir = join(ROOT, "scraping", ...path.split("/"));
  const records = join(supplierDir, "records");
  const [brandFile] = jsonFiles(join(records, "brand"));
  const [collectionFile] = jsonFiles(join(records, "collection"));
  if (brandFile === undefined || collectionFile === undefined) throw new Error(`Import: ${records} needs a brand and a collection record`);
  const brand = readJson<ScrapedBrand>(join(records, "brand", brandFile));
  const collection = readJson<ScrapedCollection>(join(records, "collection", collectionFile));
  const products = jsonFiles(join(records, "product")).map((name) => readJson<ScrapedProduct>(join(records, "product", name)));
  const context: MapContext = {
    copy,
    folder: `scraping/${path}`,
    brandLegal: brand.legal,
    specLabels: specLabels(collection.category),
    // A composition's finish shows the swatch the collection holds for the same supplier colour code.
    ...(copy.composition === undefined ? {} : { swatchByCode: swatchesByCode(collection, copy) }),
  };

  // Map and validate everything before anything is written.
  const siteBrand = BrandSchema.parse(mapBrand(brand, context));
  const siteCollection = CollectionSchema.parse(mapCollection(collection, context));
  const siteProducts = products.map((product) => ProductSchema.parse(mapProduct(product, context)));
  const jobs = planMedia(collection, products, copy);

  const contentDir = join(ROOT, "content");
  const stale = staleSlugs(jsonFiles(join(contentDir, "products")).map((name) => name.replace(/\.json$/, "")), collection.slug, siteProducts.map((record) => record.slug));
  for (const slug of stale) {
    rmSync(join(contentDir, "products", `${slug}.json`));
    rmSync(join(ROOT, "public", "media", brand.slug, slug), { recursive: true, force: true });
  }
  for (const job of jobs) await convert(job, supplierDir);
  writeJson(join(contentDir, "brands", `${siteBrand.slug}.json`), siteBrand);
  writeJson(join(contentDir, "collections", `${siteCollection.slug}.json`), siteCollection);
  for (const record of siteProducts) writeJson(join(contentDir, "products", `${record.slug}.json`), record);
  const flagged = [siteBrand, siteCollection, ...siteProducts].filter((record) => (record.flags?.length ?? 0) > 0).map((record) => record.slug);
  return { products: siteProducts.length, pictures: jobs.length, flagged, removed: stale };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = process.argv[2];
  if (path === undefined) {
    console.error(`usage: node scripts/import-scraped.ts <BRAND>/<COLLECTION>   (${Object.keys(SUPPLIERS).join(", ")})`);
    process.exitCode = 1;
  } else {
    const result = await importSupplier(path);
    console.log(`import:scraped ${path}: ${result.products} products, ${result.pictures} pictures written`);
    if (result.flagged.length > 0) console.log(`  flagged, to be resolved before publishing: ${result.flagged.join(", ")}`);
    if (result.removed.length > 0) console.log(`  removed, no longer in the supplier folder: ${result.removed.join(", ")}`);
  }
}
