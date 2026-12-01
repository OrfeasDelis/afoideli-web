// What every part of the digest reads: the three parsed inputs, the file names its messages name, the site's taxonomy,
// and the small lookups they share (the glossary, a collected photograph, a document's path, a picture's public path).
import { collectionShort, slugify } from "./names.ts";
import type { BrandSidecar, Collected, CollectedImageEntry, SiteSidecar } from "./schemas.ts";
import { refuse } from "./schemas.ts";

/** A site category and its sub-categories, as content/taxonomy/categories.json holds them. */
export interface TaxonomyCategory {
  readonly id: string;
  readonly subs: readonly { readonly id: string }[];
}

/** A field of a family, as scraping/schemas/categories.json lists it: a product's printed label lands on one. */
export interface FamilyField {
  readonly key: string;
  readonly el: string;
  readonly en: string;
}

export interface DigestInput {
  /** The collection folder, relative to the repository and written with forward slashes: scraping/<BRAND>/<COLLECTION>. */
  readonly folder: string;
  /** The brand folder that holds brand.json: scraping/<BRAND>. */
  readonly brandFolder: string;
  readonly collected: Collected;
  /** The sidecar's file name in data/ (site.json, or site.<name>.json when one collected file makes several records). */
  readonly sidecar?: string;
  readonly site: SiteSidecar;
  readonly brand: BrandSidecar;
  readonly taxonomy: readonly TaxonomyCategory[];
  /** Each family's fields, by category id (scraping/schemas/categories.json). */
  readonly families: Readonly<Record<string, readonly FamilyField[]>>;
  /** The extracted text of each collected document that has one, by its textFile path: what a correction may cite. */
  readonly documentTexts: Readonly<Record<string, string>>;
}

export interface Context {
  readonly input: DigestInput;
  readonly collected: Collected;
  readonly site: SiteSidecar;
  readonly brand: BrandSidecar;
  /** The files the messages name. */
  readonly files: { readonly collected: string; readonly site: string; readonly brand: string };
  /** The collection's short name, its slug without the brand's: the folder of its pictures under /media/<brand>/. */
  readonly short: string;
}

export function contextOf(input: DigestInput): Context {
  return {
    input,
    collected: input.collected,
    site: input.site,
    brand: input.brand,
    files: { collected: `${input.folder}/data/collected.json`, site: `${input.folder}/data/${input.sidecar ?? "site.json"}`, brand: `${input.brandFolder}/brand.json` },
    short: collectionShort(input.brand.slug, input.site.slug),
  };
}

/** The Greek the sidecar's glossary gives a printed English string; the digest stops on a string it has none for. */
export function greek(ctx: Context, english: string): string {
  const found = ownEntry(ctx.site.glossary, english);
  return found ?? refuse(ctx.files.site, "glossary", `no Greek for "${english}"; add it to the glossary`);
}

const fileName = (file: string): string => file.split("/").pop() ?? file;
const baseName = (file: string): string => fileName(file).replace(/\.[^.]+$/, "");

/** A document's path from the repository: its one copy in the brand folder when brand.json names it, else beside the collection. */
export function documentPath(ctx: Context, file: string): string {
  const mapped = ownEntry(ctx.brand.documents, fileName(file));
  return mapped === undefined ? `${ctx.input.folder}/${file}` : `${ctx.input.brandFolder}/${mapped}`;
}

/**
 * The name a page reference («file.pdf#page=n») finds a collected document by: its file's name; for a document supplied
 * by hand, which collected.json holds with no file and no address so that it is never copied or offered (the owner's
 * price lists), its title; none for a document with an address and no file, which no one has read.
 */
export function documentName(document: { readonly file?: string | null; readonly url?: string | null; readonly title: string }): string | null {
  if (document.file != null) return fileName(document.file);
  return document.url == null ? document.title : null;
}

/** The document file name a "<file>#page=<n>" reference points at, and the page; null for any other reference. */
export function pageReference(reference: string | null | undefined): { readonly file: string; readonly page: number } | null {
  const match = /^([^#/]+)#page=(\d+)$/.exec(reference ?? "");
  return match?.[1] === undefined || match[2] === undefined ? null : { file: match[1], page: Number(match[2]) };
}

/** A picture's public path: the file's own name, in the folder of the collection or of one product. */
export function picturePath(ctx: Context, file: string, folder: string = ctx.short): string {
  return `/media/${ctx.brand.slug}/${folder}/${slugify(baseName(file))}.webp`;
}

/** Every photograph collected.json lists: the collection's, then each product's. */
export function allImages(ctx: Context): readonly CollectedImageEntry[] {
  return [...ctx.collected.collection.images, ...ctx.collected.products.flatMap((product) => product.images)];
}

/** A photograph collected.json lists (the collection's or a product's), by its file; the digest stops, naming the sidecar's field, on any other. */
export function collectedImage(ctx: Context, file: string, field: string): CollectedImageEntry {
  const found = allImages(ctx).find((image) => image.file === file);
  return found ?? refuse(ctx.files.site, field, `"${file}" is not an image of collected.json`);
}

/** Every image file collected.json names: its photographs and the swatches of its options. */
export function isCollectedFile(ctx: Context, file: string): boolean {
  const { collection } = ctx.collected;
  const swatches = [...collection.colours, ...collection.finishes, ...collection.surfaces].map((option) => option.swatch);
  return allImages(ctx).some((image) => image.file === file) || swatches.includes(file);
}

/**
 * A record's own entry for a key, never one every object inherits («constructor», «toString»). The sidecar lookups by a
 * product's code, name, type, labels, file titles, captions and alts, the glossary, the brand's documents, the finish
 * groups' headings and the decor variants read through it; some other lookups keyed by printed data still index plain
 * objects (in brand.ts, decor-products.ts, digest.ts, measure.ts, media.ts, range.ts, share.ts, tables.ts and
 * technical.ts: the third code review of the Fima import lists them), which no plausible key reaches.
 */
export function ownEntry<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

/** A list for a message: the names, or «none». */
export function listed(names: readonly string[]): string {
  return names.length === 0 ? "none" : names.join(", ");
}
