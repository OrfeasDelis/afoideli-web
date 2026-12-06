// The digest step's shell (scraping/README.md, "From collected.json to a site record"): reads a collection folder's
// data/collected.json, its sidecar data/site.json, its brand folder's brand.json, the families' fields of
// scraping/schemas/categories.json and the collected documents' extracted texts, has scripts/lib/digest map them
// (pure, tested), checks the result against the site's record schemas and each picture against collected.json, and
// only then writes:
//   content/collections/<slug>.json      always (rewritten the same on a rerun)
//   content/brands/<brand>.json          only when the brand has no record yet
//   content/products/<slug>.json         one per collected product, if any
//   public/media/<brand>/<folder>/*.webp the chosen pictures, under their own file names, each picture once: one that
//                                        several records show, or that two collected files hold to the pixel (their
//                                        decoded pixels as shown and their colour profile: pictureDigest), is written
//                                        once and every record names that file (scripts/lib/digest/share.ts)
// A rerun writes the same files and removes the pictures and product records of this collection it no longer produces,
// and a product's picture folder it leaves empty. Nothing else is touched. A picture's rights are the brand file's.
//
// Usage: node scripts/digest-collected.ts scraping/<BRAND>/<COLLECTION>   (npm run digest -- scraping/KRONOS/KORE)
//        node scripts/digest-collected.ts --brand scraping/<BRAND>         rewrites content/brands/<brand>.json from the
//        brand folder's brand.json alone (after the brand file is rewritten); every source must carry its date.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { BrandSchema, CollectionSchema, ProductSchema } from "../lib/content/schemas/records.ts";
import { brandRecordOf } from "./lib/digest/brand.ts";
import { digestCollection, type Digest, type FamilyField, type TaxonomyCategory } from "./lib/digest/digest.ts";
import { MAX_SIDE, type PictureJob } from "./lib/digest/media.ts";
import { unmeasured, withPixelSizes, type PixelSizes } from "./lib/digest/measure.ts";
import { relativePaths } from "./lib/digest/paths.ts";
import { DigestError, parseBrandSidecar, parseCollected, parseSiteSidecar, type Collected } from "./lib/digest/schemas.ts";
import { pictureFolders, sharePictures, type PictureDigests } from "./lib/digest/share.ts";

export const ROOT = join(import.meta.dirname, "..");
const WEBP_QUALITY = 82;

/** The collection folder an argument names, written as the records name it: scraping/<BRAND>/<COLLECTION>. */
export function collectionFolder(argument: string): string {
  const folder = argument.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  if (!/^scraping\/[^/]+\/[^/]+$/.test(folder)) throw new DigestError(`${argument}: give a collection folder, scraping/<BRAND>/<COLLECTION>`);
  return folder;
}

/** The brand folder an argument names: scraping/<BRAND>. */
export function brandFolder(argument: string): string {
  const folder = argument.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  if (!/^scraping\/[^/]+$/.test(folder)) throw new DigestError(`${argument}: give a brand folder, scraping/<BRAND>`);
  return folder;
}

function readJson(relative: string): unknown {
  const path = join(ROOT, relative);
  if (!existsSync(path)) throw new DigestError(`${relative}: the file does not exist`);
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new DigestError(`${relative}: not valid JSON (${error instanceof Error ? error.message : String(error)})`);
  }
}

const writeJson = (relative: string, value: unknown): void => {
  const path = join(ROOT, relative);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};

function taxonomy(): readonly TaxonomyCategory[] {
  const categories = readJson("content/taxonomy/categories.json") as readonly { id: string; subs?: readonly { id: string }[] }[];
  return categories.map((category) => ({ id: category.id, subs: (category.subs ?? []).map((sub) => ({ id: sub.id })) }));
}

/** Each family's fields, by category id, as scraping/schemas/categories.json lists them: a product's printed labels land on them. */
function families(): Readonly<Record<string, readonly FamilyField[]>> {
  const categories = readJson("scraping/schemas/categories.json") as readonly { id: string; specs: readonly FamilyField[] }[];
  return Object.fromEntries(categories.map((category) => [category.id, category.specs.map(({ key, el, en }) => ({ key, el, en }))]));
}

/** The extracted text of each collected document that has one, by its path in the folder: what a correction may cite. */
function documentTexts(folder: string, collected: Collected): Readonly<Record<string, string>> {
  const relative = relativePaths(collected, folder, `${folder}/data/collected.json`);
  const documents = [...relative.collection.documents, ...relative.products.flatMap((product) => product.documents)];
  const files = [...new Set(documents.flatMap((document) => (typeof document.textFile === "string" ? [document.textFile] : [])))];
  return Object.fromEntries(files.flatMap((file) => (existsSync(join(ROOT, folder, file)) ? [[file, readFileSync(join(ROOT, folder, file), "utf8")]] : [])));
}

/**
 * A picture's pixel size as it is shown: after its EXIF orientation, which writePicture applies (sharp's rotate) before it
 * resizes to the size the record states, so that a picture stored one way and shown another is never stretched.
 */
export async function pixelSizeOf(path: string): Promise<{ readonly width: number; readonly height: number }> {
  const { width, height } = (await sharp(path).metadata()).autoOrient;
  return { width, height };
}

/** The pixel size of each listed file that exists, read from the file (the collector recorded none). */
async function measureFiles(folder: string, files: readonly string[]): Promise<PixelSizes> {
  const entries = await Promise.all(
    files.map(async (file) => {
      const path = join(ROOT, folder, file);
      if (!existsSync(path)) return [];
      return [[file, await pixelSizeOf(path)] as const];
    }),
  );
  return Object.fromEntries(entries.flat());
}

/** Every planned picture exists, and its pixel size is the one collected.json records. */
async function checkPictures(folder: string, pictures: readonly PictureJob[]): Promise<void> {
  for (const job of pictures) {
    const from = join(ROOT, folder, job.from);
    if (!existsSync(from)) throw new DigestError(`${folder}/data/collected.json: collection.images: ${job.from} is not in ${folder}`);
    const { width, height } = await pixelSizeOf(from);
    if (job.sourceWidth !== null && (width !== job.sourceWidth || height !== job.sourceHeight)) {
      throw new DigestError(`${folder}/data/collected.json: collection.images: ${job.from} is ${width}×${height} px, but collected.json records ${job.sourceWidth}×${job.sourceHeight}`);
    }
  }
}

/**
 * What tells two collected files alike: the digest (sha-256) of the picture a file holds as it is shown, its decoded
 * pixels after its EXIF orientation, with their size and channels, and its colour profile. A file's bytes would tell
 * apart one photograph the maker saved twice under other metadata (WOW Design's Stripes Transition Ice white, Gloss and
 * Matt: 108930.jpg and 108931.jpg, alike to the pixel but for a few bytes of XMP), which is one picture, written once.
 */
export async function pictureDigest(path: string): Promise<string> {
  const { icc } = await sharp(path).metadata();
  const { data, info } = await sharp(path).rotate().raw().toBuffer({ resolveWithObject: true });
  return createHash("sha256")
    .update(`${info.width}×${info.height}×${info.channels}; icc ${icc?.length ?? 0};`)
    .update(icc ?? Buffer.alloc(0))
    .update(data)
    .digest("hex");
}

/** The digest of the picture each planned file holds (pictureDigest), by its path in the collection folder. */
async function pictureDigests(folder: string, pictures: readonly PictureJob[]): Promise<PictureDigests> {
  const files = [...new Set(pictures.map((job) => job.from))];
  return Object.fromEntries(await Promise.all(files.map(async (file) => [file, await pictureDigest(join(ROOT, folder, file))] as const)));
}

async function writePicture(folder: string, job: PictureJob): Promise<void> {
  const to = join(ROOT, "public", job.to);
  mkdirSync(dirname(to), { recursive: true });
  // sharp is asked for the size the record names, so the file and the record always agree to the pixel.
  const resize =
    job.width !== null && job.height !== null
      ? { width: job.width, height: job.height, fit: "fill" as const }
      : { width: MAX_SIDE, height: MAX_SIDE, fit: "inside" as const, withoutEnlargement: true };
  await sharp(join(ROOT, folder, job.from)).rotate().resize(resize).webp({ quality: WEBP_QUALITY }).toFile(to);
}

/** The pictures of the folders this digest writes to that it no longer plans. */
function stalePictures(pictures: readonly PictureJob[], folders: readonly string[]): readonly string[] {
  const planned = new Set(pictures.map((job) => job.to));
  return folders.flatMap((folder) => {
    const path = join(ROOT, "public", folder);
    if (!existsSync(path)) return [];
    return readdirSync(path)
      .filter((name) => name.endsWith(".webp") && !planned.has(`${folder}/${name}`))
      .map((name) => `${folder}/${name}`);
  });
}

/** Removes each of the folders that is left without a file. */
function removeEmpty(folders: readonly string[]): void {
  for (const folder of folders) {
    const path = join(ROOT, "public", folder);
    if (existsSync(path) && readdirSync(path).length === 0) rmdirSync(path);
  }
}

/** The product records of this collection that the digest no longer produces. */
function staleProducts(collectionId: string, kept: readonly string[]): readonly string[] {
  const folder = join(ROOT, "content", "products");
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.replace(/\.json$/, ""))
    .filter((slug) => !kept.includes(slug) && (JSON.parse(readFileSync(join(folder, `${slug}.json`), "utf8")) as { collection?: unknown }).collection === collectionId)
    .sort();
}

export interface DigestResult {
  readonly collection: string;
  readonly brandWritten: boolean;
  readonly products: number;
  readonly pictures: number;
  /** The copies of a picture not written, because one file holds it for every record that shows it. */
  readonly copies: number;
  readonly removed: readonly string[];
}

/**
 * The sidecars of a collection folder's data/: site.json, or one site.<name>.json per record when one collected file holds
 * several collections (Decor Walther's three series), in name order. Both kinds at once is refused.
 */
export function sidecarNames(files: readonly string[]): readonly string[] {
  const single = files.includes("site.json");
  const named = files.filter((name) => /^site\.[a-z0-9-]+\.json$/.test(name)).sort();
  if (single && named.length > 0) throw new DigestError("a collection folder holds both data/site.json and data/site.<name>.json; keep one kind");
  return single ? ["site.json"] : named;
}

/** Reads, maps and checks everything before anything is written; then writes, and removes this collection's stale files. */
export async function digestFolder(argument: string, sidecar = "site.json"): Promise<DigestResult> {
  const folder = collectionFolder(argument);
  const brandFolder = folder.split("/").slice(0, 2).join("/");
  const parsed = parseCollected(readJson(`${folder}/data/collected.json`), `${folder}/data/collected.json`);
  const collected = withPixelSizes(parsed, await measureFiles(folder, unmeasured(parsed)));
  const mapped: Digest = digestCollection({
    folder,
    brandFolder,
    collected,
    sidecar,
    site: parseSiteSidecar(readJson(`${folder}/data/${sidecar}`), `${folder}/data/${sidecar}`),
    brand: parseBrandSidecar(readJson(`${brandFolder}/brand.json`), `${brandFolder}/brand.json`),
    taxonomy: taxonomy(),
    families: families(),
    documentTexts: documentTexts(folder, collected),
  });
  await checkPictures(folder, mapped.pictures);
  const digest = sharePictures(mapped, await pictureDigests(folder, mapped.pictures), `${folder}/data/collected.json`);
  const collection = CollectionSchema.parse(digest.collection);
  const brand = BrandSchema.parse(digest.brand);
  const products = digest.products.map((product) => ProductSchema.parse(product));

  const productSlugs = products.map((product) => product.slug);
  const oldProducts = staleProducts(collection.id, productSlugs);
  const mediaFolders = pictureFolders(mapped);
  const oldPictures = stalePictures(digest.pictures, mediaFolders);
  for (const path of oldPictures) rmSync(join(ROOT, "public", path));
  for (const slug of oldProducts) {
    rmSync(join(ROOT, "content", "products", `${slug}.json`));
    rmSync(join(ROOT, "public", "media", brand.slug, slug), { recursive: true, force: true });
  }
  for (const job of digest.pictures) await writePicture(folder, job);
  removeEmpty(mediaFolders);
  const brandFile = `content/brands/${brand.slug}.json`;
  const brandWritten = !existsSync(join(ROOT, brandFile));
  if (brandWritten) writeJson(brandFile, brand);
  writeJson(`content/collections/${collection.slug}.json`, collection);
  for (const product of products) writeJson(`content/products/${product.slug}.json`, product);
  return { collection: collection.slug, brandWritten, products: products.length, pictures: digest.pictures.length, copies: mapped.pictures.length - digest.pictures.length, removed: [...oldPictures, ...oldProducts] };
}

/** Rewrites a brand's record from its brand.json alone, checked first; returns the file written. */
export function digestBrand(argument: string): string {
  const folder = brandFolder(argument);
  const brand = BrandSchema.parse(brandRecordOf(parseBrandSidecar(readJson(`${folder}/brand.json`), `${folder}/brand.json`), folder, null));
  const file = `content/brands/${brand.slug}.json`;
  writeJson(file, brand);
  return file;
}

if (process.argv[1] && process.argv[2] === "--brand" && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(`digest --brand: ${digestBrand(process.argv[3] ?? "")} rewritten\n  next: npm run content:check`);
  } catch (error) {
    console.error(error instanceof DigestError ? error.message : error);
    process.exitCode = 1;
  }
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argument = process.argv[2];
  if (argument === undefined) {
    console.error("usage: node scripts/digest-collected.ts scraping/<BRAND>/<COLLECTION>   (npm run digest -- scraping/<BRAND>/<COLLECTION>)");
    process.exitCode = 1;
  } else {
    try {
      const data = join(ROOT, collectionFolder(argument), "data");
      const names = existsSync(data) ? sidecarNames(readdirSync(data)) : ["site.json"];
      for (const name of names.length === 0 ? ["site.json"] : names) {
        const result = await digestFolder(argument, name);
        const copies = result.copies === 0 ? "" : ` (${result.copies} ${result.copies === 1 ? "copy" : "copies"} not written: each picture once)`;
        console.log(`digest ${argument} (${name}): content/collections/${result.collection}.json, ${result.products} products, ${result.pictures} pictures${copies}; brand record ${result.brandWritten ? "written" : "kept"}`);
        if (result.removed.length > 0) console.log(`  removed, no longer produced: ${result.removed.join(", ")}`);
      }
      console.log("  next: npm run content:check");
    } catch (error) {
      console.error(error instanceof DigestError ? error.message : error);
      process.exitCode = 1;
    }
  }
}
