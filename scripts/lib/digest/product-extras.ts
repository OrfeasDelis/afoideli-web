// What a product prints beyond its labelled specs, shown where the sidecar says so (scraping/README.md, products.technical
// and products.features). A product's own technical table (a tap's flow rate at each pressure, from its technical sheet)
// is read by the collection table's rules (technical.ts) with the sidecar's products.technical: the same columns and source
// line for every product, and each correction, row left out, blank cell and unread norm for the products it names, since
// each sheet is a product's own; a product whose rows are all left out shows no table. The document and pages its rows
// are printed on («ZVE546.pdf#page=5») join the product's sources, with the document's address; a row that cites a
// document the product does not hold stops the digest. Its printed features (the attributes its page prints, «Water
// Saving», «Low lead») are its features, each once, with the glossary's Greek, but one whose words its summary already
// shows: the page does not say it twice, and one the sidecar withholds while the maker's sources disagree about it
// (products.items[].withheldFeatures), whose note goes to the product's unknown. A sidecar that asks for either where no
// product prints it, or names a product that prints no table, or withholds a feature the product does not print, stops
// the digest, so the word never outlives its need; so does a withheld feature whose words another shown feature or the
// summary still prints. What its source says is sold separately or required (products[].separate) is its scope's
// separate list where the sidecar's products.separate asks, by the features' rules.
import type { z } from "zod";
import type { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { documentPath, greek, listed, ownEntry, pageReference, type Context } from "./context.ts";
import type { CollectedDocumentEntry, CollectedProductEntry, ProductTechnicalMapping, TechnicalMapping } from "./schemas.ts";
import { DigestError, refuse } from "./schemas.ts";
import { mapTechnical, technicalNote } from "./technical.ts";
import { printsWords, typeset } from "./text.ts";

type SiteProduct = z.output<typeof ProductSchema>;

/** The fields a product gains, the sentences its unknown gains with them, and the documents they are printed in. */
export interface ProductExtras {
  readonly fields: Pick<SiteProduct, "technical" | "features" | "scope">;
  readonly unknown: readonly string[];
  readonly sources: SiteProduct["sources"];
}

/** The lists of a product table whose entries each name the products they are for. */
const ENTRY_LISTS = ["fixes", "leaveOut", "blanks", "unreadNorms"] as const;
type EntryList = (typeof ENTRY_LISTS)[number];

const isWeb = (address: string | null | undefined): address is string => /^https?:\/\//.test(address ?? "");
const fileName = (file: string | null | undefined): string => (file ?? "").split("/").pop() ?? "";

/** Whether a sidecar's key names the product: its printed code, else its name. */
const isProduct = (product: CollectedProductEntry, key: string): boolean => key === product.code || key === product.name;

/** The features a product prints: its page's attributes, as printed, each once. */
function printedFeatures(product: CollectedProductEntry): readonly string[] {
  return [...new Set((product.features ?? []).map((feature) => (typeof feature === "string" ? feature : feature.text)))];
}

interface Named {
  readonly products: readonly string[];
}

/** The sidecar's table for one product: the columns and source line, and the entries that name it, with each one's place in the sidecar. */
function tableFor(map: ProductTechnicalMapping, product: CollectedProductEntry): { readonly map: TechnicalMapping; readonly places: Readonly<Record<EntryList, readonly number[]>> } {
  const named = (entry: Named): boolean => entry.products.some((key) => isProduct(product, key));
  const placesOf = (entries: readonly Named[]): readonly number[] => entries.flatMap((entry, at) => (named(entry) ? [at] : []));
  return {
    map: { source: map.source, columns: map.columns, fixes: map.fixes.filter(named), leaveOut: map.leaveOut.filter(named), blanks: map.blanks.filter(named), unreadNorms: map.unreadNorms.filter(named) },
    places: { fixes: placesOf(map.fixes), leaveOut: placesOf(map.leaveOut), blanks: placesOf(map.blanks), unreadNorms: placesOf(map.unreadNorms) },
  };
}

/** A refusal of the collection table's rules, named for the product: its sidecar field, each entry by its own place, and its own rows. */
function asProducts(error: unknown, index: number, places: Readonly<Record<EntryList, readonly number[]>>): never {
  if (!(error instanceof DigestError)) throw error;
  const message = error.message
    .replace(/: technical\.(fixes|leaveOut|blanks|unreadNorms)\[(\d+)\]/gu, (_, list: EntryList, at: string) => `: products.technical.${list}[${places[list][Number(at)]}]`)
    .replace(/: technical\b/gu, ": products.technical")
    .replace(/collection\.technical\[/gu, `products[${index}].technical[`);
  throw new DigestError(message);
}

/** The product's table, read by technical.ts as if its rows were the collection's; none where it prints no row or shows none. */
function productTechnical(ctx: Context, product: CollectedProductEntry, index: number): ReturnType<typeof mapTechnical> {
  const map = ctx.site.products?.technical;
  const rows = product.technical ?? [];
  if (map === undefined || rows.length === 0) return undefined;
  const own = tableFor(map, product);
  const context: Context = {
    ...ctx,
    site: { ...ctx.site, technical: own.map },
    collected: { ...ctx.collected, collection: { ...ctx.collected.collection, technical: rows } },
  };
  try {
    const parts = mapTechnical(context);
    return parts === undefined || parts.table.rows.length === 0 ? undefined : parts;
  } catch (error) {
    return asProducts(error, index, own.places);
  }
}

/** The sidecar's entry for a product: by its printed code, else its name (as products.ts finds it). */
function itemOf(ctx: Context, product: CollectedProductEntry): { readonly key: string; readonly withheld: readonly { readonly feature: string; readonly note: string }[] } {
  const items = ctx.site.products?.items ?? {};
  const key = product.code != null && ownEntry(items, product.code) !== undefined ? product.code : product.name;
  return { key, withheld: ownEntry(items, key)?.withheldFeatures ?? [] };
}

/**
 * The features the sidecar withholds from a product while the maker's sources disagree, each a feature it prints, named
 * once, and only where the sidecar shows the features; the digest stops on any other.
 */
function withheldFeatures(ctx: Context, product: CollectedProductEntry): ReturnType<typeof itemOf> {
  const item = itemOf(ctx, product);
  const field = `products.items["${item.key}"].withheldFeatures`;
  if (item.withheld.length > 0 && ctx.site.products?.features !== true) refuse(ctx.files.site, field, "a feature is withheld only where products.features shows the features");
  const printed = printedFeatures(product);
  item.withheld.forEach(({ feature }, at) => {
    if (!printed.includes(feature)) refuse(ctx.files.site, `${field}[${at}].feature`, `"${feature}" is not a printed feature of this product (${listed(printed)})`);
    if (item.withheld.findIndex((other) => other.feature === feature) !== at) refuse(ctx.files.site, `${field}[${at}].feature`, `"${feature}" is withheld twice`);
  });
  return item;
}

/** The parts a product's source says are sold separately or required, as printed, each once (products[].separate). */
function printedParts(product: CollectedProductEntry): readonly string[] {
  return [...new Set((product.separate ?? []).map((part) => part.text))];
}

/**
 * The parts in Greek, as the scope's separate list, but one whose words its summary shows; none without the sidecar's
 * word (products.separate) or where the product prints none.
 */
function separateParts(ctx: Context, product: CollectedProductEntry, summary: string): readonly { readonly el: string; readonly en: string }[] | undefined {
  if (ctx.site.products?.separate !== true) return undefined;
  const shown = printedParts(product).filter((part) => !printsWords(summary, part, { anyCase: true }));
  return shown.length === 0 ? undefined : shown.map((part) => typeset({ el: greek(ctx, part), en: part }));
}

/** The product's printed features in Greek, but those its summary shows and those withheld; none without the sidecar's word. */
function productFeatures(ctx: Context, product: CollectedProductEntry, summary: string, withheld: readonly string[]): SiteProduct["features"] {
  if (ctx.site.products?.features !== true) return undefined;
  const shown = printedFeatures(product).filter((feature) => !withheld.includes(feature) && !printsWords(summary, feature, { anyCase: true }));
  return shown.length === 0 ? undefined : shown.map((feature) => typeset({ el: greek(ctx, feature), en: feature }));
}

/**
 * The product's documents its table's rows are printed on, each with the pages, as the collection's sources name a
 * collected document: by its title and kind, its file, its address and «PDF page n», dated by the day the file was
 * retrieved where collected.json gives one, else by its product's page or the collection's. A row that cites a
 * document the product does not hold stops the digest.
 */
function tableSources(ctx: Context, product: CollectedProductEntry, index: number): SiteProduct["sources"] {
  const held = new Map(product.documents.flatMap((document) => (document.file == null ? [] : [[fileName(document.file), { ...document, file: document.file }] as const])));
  const cited = (product.technical ?? []).reduce((byFile, row, at) => {
    const found = pageReference(row.sourceUrl);
    if (found === null) return byFile;
    const document =
      held.get(found.file) ??
      refuse(ctx.files.collected, `products[${index}].technical[${at}].sourceUrl`, `"${row.sourceUrl ?? ""}" cites ${found.file}, which is not one of this product's documents (${listed([...held.keys()])})`);
    const known = byFile.get(found.file)?.pages ?? [];
    return new Map([...byFile, [found.file, { document, pages: known.includes(found.page) ? known : [...known, found.page].sort((a, b) => a - b) }]]);
  }, new Map<string, { readonly document: CollectedDocumentEntry & { readonly file: string }; readonly pages: readonly number[] }>());
  return [...cited.values()].map(({ document, pages }) => ({
    label: `${ctx.collected.brand.name}, ${document.title}${document.kind ? `, ${document.kind}` : ""} (PDF)`,
    file: documentPath(ctx, document.file),
    ...(isWeb(document.url) ? { url: document.url } : {}),
    page: `PDF ${pages.length === 1 ? "page" : "pages"} ${pages.join(", ")}`,
    retrieved: document.retrieved ?? product.retrieved ?? ctx.collected.retrieved,
  }));
}

/**
 * A withheld feature's words still reach the page where another shown feature or the summary prints them (white space,
 * letter case and Unicode form aside): the digest stops, naming where, so that withholding is never half done.
 */
function checkWithheldWords(ctx: Context, key: string, withheld: readonly { readonly feature: string }[], shown: readonly string[], summary: string): void {
  const nfc = (text: string): string => text.normalize("NFC");
  withheld.forEach(({ feature }, at) => {
    const prints = (text: string): boolean => printsWords(nfc(text), nfc(feature), { anyCase: true });
    const where = shown.find(prints);
    const place = where !== undefined ? `its feature "${where}"` : prints(summary) ? "its summary" : null;
    if (place !== null) refuse(ctx.files.site, `products.items["${key}"].withheldFeatures[${at}].feature`, `"${feature}" is withheld, but the product still shows its words in ${place}`);
  });
}

/** What the product gains beyond its specs, where the sidecar shows it; `summary` is the English its page shows as its summary. */
export function productExtras(ctx: Context, product: CollectedProductEntry, index: number, summary: string): ProductExtras {
  const technical = productTechnical(ctx, product, index);
  const item = withheldFeatures(ctx, product);
  const withheld = item.withheld;
  const features = productFeatures(
    ctx,
    product,
    summary,
    withheld.map((entry) => entry.feature),
  );
  const withheldTexts = withheld.map((entry) => entry.feature);
  const shownPrinted = features === undefined ? [] : printedFeatures(product).filter((feature) => !withheldTexts.includes(feature) && !printsWords(summary, feature, { anyCase: true }));
  checkWithheldWords(ctx, item.key, withheld, shownPrinted, summary);
  const separate = separateParts(ctx, product, summary);
  return {
    fields: {
      ...(technical === undefined ? {} : { technical: technical.table }),
      ...(features === undefined ? {} : { features: [...features] }),
      ...(separate === undefined ? {} : { scope: { included: [], separate: [...separate], shown: [] } }),
    },
    unknown: [...technicalNote(technical?.words ?? []), ...new Set(withheld.map((entry) => entry.note))],
    sources: technical === undefined ? [] : tableSources(ctx, product, index),
  };
}

/**
 * The sidecar asks for a product table or features only where a product of collected.json prints them, and each entry
 * of its product table names products that print a table.
 */
export function checkProductExtras(ctx: Context): void {
  const { products } = ctx.collected;
  const table = ctx.site.products?.technical;
  const printsTable = (product: CollectedProductEntry): boolean => (product.technical ?? []).length > 0;
  if (table !== undefined && !products.some(printsTable)) refuse(ctx.files.site, "products.technical", "no product of collected.json prints a technical table");
  if (ctx.site.products?.features === true && !products.some((product) => printedFeatures(product).length > 0)) {
    refuse(ctx.files.site, "products.features", "no product of collected.json prints a feature");
  }
  if (ctx.site.products?.separate === true && !products.some((product) => printedParts(product).length > 0)) {
    refuse(ctx.files.site, "products.separate", "no product of collected.json prints a part sold separately");
  }
  for (const list of ENTRY_LISTS) {
    (table?.[list] ?? []).forEach((entry, at) => {
      entry.products.forEach((key, place) => {
        if (!products.some((product) => isProduct(product, key) && printsTable(product))) {
          refuse(ctx.files.site, `products.technical.${list}[${at}].products[${place}]`, `"${key}" is no product of collected.json that prints a technical table`);
        }
      });
    });
  }
}
