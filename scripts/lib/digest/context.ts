// What every part of the digest reads: the three parsed inputs, the file names its messages name, the site's taxonomy,
// and the small lookups they share (the glossary, a collected photograph, a document's path, a picture's public path).
import { collectionShort } from "../scraped/paths.ts";
import { slugify } from "../scraped/translate.ts";
import type { BrandSidecar, Collected, CollectedImageEntry, SiteSidecar } from "./schemas.ts";
import { refuse } from "./schemas.ts";

/** A site category and its sub-categories, as content/taxonomy/categories.json holds them. */
export interface TaxonomyCategory {
  readonly id: string;
  readonly subs: readonly { readonly id: string }[];
}

export interface DigestInput {
  /** The collection folder, relative to the repository and written with forward slashes: scraping/<BRAND>/<COLLECTION>. */
  readonly folder: string;
  /** The brand folder that holds brand.json: scraping/<BRAND>. */
  readonly brandFolder: string;
  readonly collected: Collected;
  readonly site: SiteSidecar;
  readonly brand: BrandSidecar;
  readonly taxonomy: readonly TaxonomyCategory[];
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
    files: { collected: `${input.folder}/data/collected.json`, site: `${input.folder}/data/site.json`, brand: `${input.brandFolder}/brand.json` },
    short: collectionShort(input.brand.slug, input.site.slug),
  };
}

/** The Greek the sidecar's glossary gives a printed English string; the digest stops on a string it has none for. */
export function greek(ctx: Context, english: string): string {
  const found = ctx.site.glossary[english];
  return found ?? refuse(ctx.files.site, "glossary", `no Greek for "${english}"; add it to the glossary`);
}

const fileName = (file: string): string => file.split("/").pop() ?? file;
const baseName = (file: string): string => fileName(file).replace(/\.[^.]+$/, "");

/** A document's path from the repository: its one copy in the brand folder when brand.json names it, else beside the collection. */
export function documentPath(ctx: Context, file: string): string {
  const mapped = ctx.brand.documents[fileName(file)];
  return mapped === undefined ? `${ctx.input.folder}/${file}` : `${ctx.input.brandFolder}/${mapped}`;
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

/** A photograph collected.json lists, by its file; the digest stops, naming the sidecar's field, on any other. */
export function collectedImage(ctx: Context, file: string, field: string): CollectedImageEntry {
  const found = ctx.collected.collection.images.find((image) => image.file === file);
  return found ?? refuse(ctx.files.site, field, `"${file}" is not an image of collected.json`);
}

/** A list for a message: the names, or «none». */
export function listed(names: readonly string[]): string {
  return names.length === 0 ? "none" : names.join(", ");
}
