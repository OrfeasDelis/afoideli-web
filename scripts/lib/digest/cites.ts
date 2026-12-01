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

/** The product's cited documents as sources, each once, in the order first cited; none where it cites nothing. */
export function citedSources(ctx: Context, product: CollectedProductEntry, index: number, shown: ShownFacts): Sources {
  const cites = product.cites ?? [];
  if (cites.length === 0) return [];
  // A document is held by its file's name, or, supplied by hand with no file and no address, by its title (documentName).
  const held = [...product.documents, ...ctx.collected.collection.documents].flatMap((document) => {
    const name = documentName(document);
    return name === null ? [] : [[name, document] as const];
  });
  const byName = new Map(held);
  const cited = cites.reduce((byFile, cite, at) => {
    const field = `products[${index}].cites[${at}]`;
    const found = pageReference(cite) ?? refuse(ctx.files.collected, field, `"${cite}" is not a document page («file.pdf#page=n»)`);
    // Two documents that answer to one name (two hand-supplied lists of one title, a title that is another's file name)
    // would bind the cite to whichever comes first: the digest stops, naming both.
    const answering = held.filter(([name]) => name === found.file).map(([, document]) => document);
    if (answering.length > 1) {
      const both = answering.map((document) => `«${document.title}»${document.file == null ? " (supplied by hand)" : ` (${document.file})`}`);
      refuse(ctx.files.collected, `products[${index}].cites`, `two documents answer to the name ${found.file}: ${both.join(" and ")}; give one another title`);
    }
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
