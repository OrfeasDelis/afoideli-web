// The documents a product's shown facts come from, among its sources (products[].cites in collected.json): a net weight
// read from a technical sheet, a note printed on it. Each cite is a document page («ASLAI.pdf#page=2») of one of the
// product's own documents, else of the collection's; each document cited gives one source line, with its title and
// kind, its file, its address, the pages cited and the day its file was retrieved (else its product's, else the
// collection's), as tableSources gives a technical table's. A document supplied by hand, which collected.json holds
// with no file and no address so that it is never copied or offered (the owner's price lists), is cited by its title,
// and its line names no file. Once a product cites, each fact it shows that points at a document page (a spec's or a
// feature's sourceUrl) must be among its cites, so that no such fact enters the site without its document. Without
// cites nothing changes. Pure.
import type { z } from "zod";
import type { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { documentName, documentPath, listed, pageReference, type Context } from "./context.ts";
import type { CollectedDocumentEntry, CollectedProductEntry } from "./schemas.ts";
import { refuse } from "./schemas.ts";

type Sources = z.output<typeof ProductSchema>["sources"];

const isWeb = (address: string | null | undefined): address is string => /^https?:\/\//.test(address ?? "");

/** What the product shows that may point at a document page: its specs by place, its features by text. */
export interface ShownFacts {
  readonly specs: readonly number[];
  readonly features: readonly string[];
  /** Its parts sold separately or required, by text (products[].separate). */
  readonly separate: readonly string[];
}

/** Each shown fact that points at a document page is cited. */
function checkShown(ctx: Context, product: CollectedProductEntry, index: number, cites: readonly string[], shown: ShownFacts): void {
  const uncited = (reference: string | null | undefined): boolean => pageReference(reference) !== null && !cites.includes(reference ?? "");
  shown.specs.forEach((at) => {
    const reference = product.specs[at]?.sourceUrl;
    if (uncited(reference)) refuse(ctx.files.collected, `products[${index}].specs[${at}].sourceUrl`, `"${reference ?? ""}" is shown and is not among the product's cites`);
  });
  (product.features ?? []).forEach((feature, at) => {
    if (typeof feature === "string" || !shown.features.includes(feature.text)) return;
    if (uncited(feature.sourceUrl)) refuse(ctx.files.collected, `products[${index}].features[${at}].sourceUrl`, `"${feature.sourceUrl ?? ""}" is shown and is not among the product's cites`);
  });
  (product.separate ?? []).forEach((part, at) => {
    if (!shown.separate.includes(part.text)) return;
    if (uncited(part.sourceUrl)) refuse(ctx.files.collected, `products[${index}].separate[${at}].sourceUrl`, `"${part.sourceUrl ?? ""}" is shown and is not among the product's cites`);
  });
}

/** A document's identity: its file; one with no file (supplied by hand) is itself, every field alike. */
const identity = (document: CollectedDocumentEntry): string => (document.file == null ? `entry:${sortedJson(document)}` : `file:${document.file}`);

/** A value as JSON with every object's keys in sorted order, so that the order a collector wrote them in counts for nothing. */
function sortedJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(sortedJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${sortedJson((value as Readonly<Record<string, unknown>>)[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

/** The documents, each once by its identity. */
export function distinct(documents: readonly CollectedDocumentEntry[]): readonly CollectedDocumentEntry[] {
  return documents.filter((document, at) => documents.findIndex((other) => identity(other) === identity(document)) === at);
}

const COUNTS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** Why a name two documents or more answer to is refused: how many, each named, and the advice that fits them. */
export function sharedName(name: string, documents: readonly CollectedDocumentEntry[]): string {
  const each = documents.map((document) => `«${document.title}»${document.file == null ? " (supplied by hand)" : ` (${document.file})`}`);
  const files = documents.filter((document) => document.file != null).length;
  const advice =
    files === documents.length
      ? "rename the files so that each has a name of its own"
      : files === 0
        ? "give each a title of its own"
        : `rename the file${files === 1 ? "" : "s"}, or give the document${documents.length - files === 1 ? "" : "s"} supplied by hand another title`;
  return `${COUNTS[documents.length] ?? String(documents.length)} documents answer to the name ${name}: ${each.join(", ")}; ${advice}`;
}

/** The product's cited documents as sources, each once, in the order first cited; none where it cites nothing. */
export function citedSources(ctx: Context, product: CollectedProductEntry, index: number, shown: ShownFacts): Sources {
  const cites = product.cites ?? [];
  if (cites.length === 0) return [];
  // A document is held by its file's name, or, supplied by hand with no file and no address, by its title (documentName).
  const held = [...product.documents, ...ctx.collected.collection.documents].flatMap((document) => {
    const name = documentName(document);
    return name === null ? [] : [[name, document] as const];
  });
  const byName = new Map(held.slice().reverse());
  const cited = cites.reduce((byFile, cite, at) => {
    const field = `products[${index}].cites[${at}]`;
    const found = pageReference(cite) ?? refuse(ctx.files.collected, field, `"${cite}" is not a document page («file.pdf#page=n»)`);
    // Two documents that answer to one name (two hand-supplied lists of one title, a title that is another's file name,
    // two files of one name in other folders) would bind the cite to whichever comes first: the digest stops, naming
    // them. One document listed twice (a product's file also among the collection's) is one.
    const answering = distinct(held.filter(([name]) => name === found.file).map(([, document]) => document));
    if (answering.length > 1) refuse(ctx.files.collected, `products[${index}].cites`, sharedName(found.file, answering));
    const document =
      byName.get(found.file) ??
      refuse(ctx.files.collected, field, `"${cite}" cites ${found.file}, which is not a document of this product or of the collection (${listed([...new Set(held.map(([name]) => name))])})`);
    const known = byFile.get(found.file)?.pages ?? [];
    return new Map([...byFile, [found.file, { document, pages: known.includes(found.page) ? known : [...known, found.page].sort((a, b) => a - b) }]]);
  }, new Map<string, { readonly document: CollectedDocumentEntry; readonly pages: readonly number[] }>());
  checkShown(ctx, product, index, cites, shown);
  return [...cited.values()].map(({ document, pages }) => ({
    label: `${ctx.collected.brand.name}, ${document.title}${document.kind ? `, ${document.kind}` : ""} (PDF)`,
    file: document.file == null ? null : documentPath(ctx, document.file),
    ...(isWeb(document.url) ? { url: document.url } : {}),
    page: `PDF ${pages.length === 1 ? "page" : "pages"} ${pages.join(", ")}`,
    retrieved: document.retrieved ?? product.retrieved ?? ctx.collected.retrieved,
  }));
}
