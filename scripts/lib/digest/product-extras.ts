// What a product prints beyond its labelled specs, shown where the sidecar says so (scraping/README.md, products.technical
// and products.features). A product's own technical table (a tap's flow rate at each pressure, from its technical sheet)
// is read by the collection table's rules (technical.ts) with the sidecar's products.technical: the same columns, source
// line, corrections and rows left out, each product's rows on their own. Its printed features (the attributes its page
// prints, «Water Saving», «Low lead») are its features, each with the glossary's Greek, but one whose words its printed
// description already prints, which its summary shows: the page does not say it twice. The document and pages a table's
// rows are printed on («ZVE546.pdf#page=5») join the product's sources. A sidecar that asks for either where no product
// prints it stops the digest, so the word never outlives its need.
import type { z } from "zod";
import type { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { documentPath, greek, pageReference, type Context } from "./context.ts";
import type { CollectedProductEntry } from "./schemas.ts";
import { DigestError, refuse } from "./schemas.ts";
import { mapTechnical, technicalNote } from "./technical.ts";
import { escapeRegExp, typeset } from "./text.ts";

type SiteProduct = z.output<typeof ProductSchema>;

/** The fields a product gains, the sentences its unknown gains with them, and the documents they are printed in. */
export interface ProductExtras {
  readonly fields: Pick<SiteProduct, "technical" | "features">;
  readonly unknown: readonly string[];
  readonly sources: SiteProduct["sources"];
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The rows a product prints under `technical`, each with its label and norm as the collection's rows carry them. */
function printedRows(product: CollectedProductEntry): readonly Readonly<Record<string, unknown>>[] {
  const rows = (product as Readonly<Record<string, unknown>>).technical;
  return Array.isArray(rows) ? rows.filter(isRecord).map((row) => ({ ...row, label: row.label ?? null, norm: row.norm ?? null })) : [];
}

/** The features a product prints: its page's attributes, as printed. */
function printedFeatures(product: CollectedProductEntry): readonly string[] {
  const features = (product as Readonly<Record<string, unknown>>).features;
  return Array.isArray(features) ? features.filter((feature): feature is string => typeof feature === "string" && feature.trim() !== "") : [];
}

/** A refusal of the collection table's rules, named for the product: its sidecar field and its own rows. */
function asProducts(error: unknown, index: number): never {
  if (!(error instanceof DigestError)) throw error;
  throw new DigestError(error.message.replace(/: technical\b/gu, ": products.technical").replace(/collection\.technical\[/gu, `products[${index}].technical[`));
}

/** The product's table, read by technical.ts as if its rows were the collection's; none where it prints no row. */
function productTechnical(ctx: Context, product: CollectedProductEntry, index: number): ReturnType<typeof mapTechnical> {
  const map = ctx.site.products?.technical;
  const rows = printedRows(product);
  if (map === undefined || rows.length === 0) return undefined;
  const own: Context = {
    ...ctx,
    site: { ...ctx.site, technical: map },
    collected: { ...ctx.collected, collection: { ...ctx.collected.collection, technical: rows as Context["collected"]["collection"]["technical"] } },
  };
  try {
    return mapTechnical(own);
  } catch (error) {
    return asProducts(error, index);
  }
}

/** A text's words, whole, case aside: whether `text` prints the phrase `words`. */
const prints = (text: string, words: string): boolean => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(words)}(?![\\p{L}\\p{N}])`, "iu").test(text);

/** The product's printed features in Greek, but those its printed description states; none without the sidecar's word. */
function productFeatures(ctx: Context, product: CollectedProductEntry): SiteProduct["features"] {
  if (ctx.site.products?.features !== true) return undefined;
  const shown = printedFeatures(product).filter((feature) => !prints(product.description ?? "", feature));
  return shown.length === 0 ? undefined : shown.map((feature) => typeset({ el: greek(ctx, feature), en: feature }));
}

/**
 * The product's documents its table's rows are printed on, each with the pages, as the collection's sources name a
 * collected document: by its title and kind, its file and «PDF page n».
 */
function tableSources(ctx: Context, product: CollectedProductEntry): SiteProduct["sources"] {
  const pages = printedRows(product).reduce((byFile, row) => {
    const found = pageReference(typeof row.sourceUrl === "string" ? row.sourceUrl : null);
    if (found === null) return byFile;
    const known = byFile.get(found.file) ?? [];
    return new Map([...byFile, [found.file, known.includes(found.page) ? known : [...known, found.page].sort((a, b) => a - b)]]);
  }, new Map<string, readonly number[]>());
  return [...pages].flatMap(([file, read]) => {
    const document = product.documents.find((candidate) => (candidate.file ?? "").split("/").pop() === file);
    if (document?.file == null) return [];
    return [
      {
        label: `${ctx.collected.brand.name}, ${document.title}${document.kind ? `, ${document.kind}` : ""} (PDF)`,
        file: documentPath(ctx, document.file),
        page: `PDF ${read.length === 1 ? "page" : "pages"} ${read.join(", ")}`,
        retrieved: product.retrieved ?? ctx.collected.retrieved,
      },
    ];
  });
}

/** What the product gains beyond its specs, where the sidecar shows it. */
export function productExtras(ctx: Context, product: CollectedProductEntry, index: number): ProductExtras {
  const technical = productTechnical(ctx, product, index);
  const features = productFeatures(ctx, product);
  return {
    fields: { ...(technical === undefined ? {} : { technical: technical.table }), ...(features === undefined ? {} : { features: [...features] }) },
    unknown: technicalNote(technical?.words ?? []),
    sources: technical === undefined ? [] : tableSources(ctx, product),
  };
}

/** The sidecar asks for a product table or features only where a product of collected.json prints them. */
export function checkProductExtras(ctx: Context): void {
  const { products } = ctx.collected;
  if (ctx.site.products?.technical !== undefined && !products.some((product) => printedRows(product).length > 0)) {
    refuse(ctx.files.site, "products.technical", "no product of collected.json prints a technical table");
  }
  if (ctx.site.products?.features === true && !products.some((product) => printedFeatures(product).length > 0)) {
    refuse(ctx.files.site, "products.features", "no product of collected.json prints a feature");
  }
}
