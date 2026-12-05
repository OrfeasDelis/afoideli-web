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
import { groupedParts } from "./separate-groups.ts";
import { mapTechnical, technicalNote } from "./technical.ts";
import { printsWords, typeset } from "./text.ts";

type SiteProduct = z.output<typeof ProductSchema>;

/** The fields a product gains, the sentences its unknown gains with them, and the documents they are printed in. */
export interface ProductExtras {
  readonly fields: Pick<SiteProduct, "technical" | "features" | "scope">;
  readonly unknown: readonly string[];
  readonly sources: SiteProduct["sources"];
  /** The features and parts shown, as printed (before typesetting): what the cites check compares with the printed entries. */
  readonly printed: { readonly features: readonly string[]; readonly separate: readonly string[] };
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

/** A printed text with its white space made one plain space and its ends trimmed: two spellings of one line compare equal. */
const spaced = (text: string): string => text.normalize("NFC").replace(/\s+/gu, " ").trim();

/** The parts a product's source says are sold separately or required, as printed, each once, white space aside (products[].separate). */
function printedParts(product: CollectedProductEntry): readonly { readonly text: string; readonly at: number }[] {
  const parts = (product.separate ?? []).map((part, at) => ({ text: part.text, at }));
  return parts.filter((part, place) => parts.findIndex((other) => spaced(other.text) === spaced(part.text)) === place);
}

/**
 * The parts shown, as printed: none without the sidecar's word (products.separate); but one whose words the summary
 * shows, and those a group of articles shows (`grouped`: its heading and articles, separate-groups.ts). A part that is a
 * shown feature's very line (white space and letter case aside) stops the digest, so that neither list hides it behind
 * the other, a part a group shows as well; a feature that only mentions a part («Supplied without RB 20») does not.
 */
function shownParts(ctx: Context, product: CollectedProductEntry, index: number, summary: string, features: readonly string[], grouped: readonly string[]): readonly string[] {
  if (ctx.site.products?.separate !== true) return [];
  const printed = printedParts(product).filter((part) => !printsWords(summary, part.text, { anyCase: true }));
  printed.forEach((part) => {
    const feature = features.find((text) => spaced(text).toLowerCase() === spaced(part.text).toLowerCase());
    if (feature !== undefined) refuse(ctx.files.collected, `products[${index}].separate[${part.at}]`, `"${part.text}" is printed in the shown feature "${feature}": show it in one list`);
  });
  return printed.filter((part) => !grouped.some((text) => spaced(text) === spaced(part.text))).map((part) => part.text);
}

/** The product's printed features shown, as printed: none without the sidecar's word; but those withheld and those its summary shows. */
function shownFeatures(ctx: Context, product: CollectedProductEntry, summary: string, withheld: readonly string[]): readonly string[] {
  if (ctx.site.products?.features !== true) return [];
  return printedFeatures(product).filter((feature) => !withheld.includes(feature) && !printsWords(summary, feature, { anyCase: true }));
}

/** Printed English lines with the glossary's Greek; none for none. */
const inGreek = (ctx: Context, texts: readonly string[]): readonly { readonly el: string; readonly en: string }[] | undefined =>
  texts.length === 0 ? undefined : texts.map((text) => typeset({ el: greek(ctx, text), en: text }));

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

/** What else the product shows, beside its features and parts, that a withheld feature's words must not reach. */
export interface OtherShown {
  /** The product's name. */
  readonly name: string;
  /** The English type line shown. */
  readonly type: string;
  /** The English of each key fact shown, its label and its value. */
  readonly facts: readonly { readonly label: string; readonly value: string }[];
  /** The English alt text of each picture the product shows, by file. */
  readonly alts: readonly { readonly file: string; readonly text: string }[];
}

/**
 * A text as the runs the withheld-words check compares: compatibility forms folded (NFKC: «１６０» is «160»), invisible
 * format characters removed (\p{Cf}: a zero-width space, a soft hyphen, a word joiner), letter case aside, then each
 * run of letters and each run of digits, in order; spaces, punctuation and symbols only separate them.
 */
export function runsOf(text: string): readonly string[] {
  return text.normalize("NFKC").replace(/\p{Cf}/gu, "").toLowerCase().match(/\p{L}+|\p{N}+/gu) ?? [];
}

/** Whether `runs` holds `phrase`'s runs side by side, in its order: «spout 160 mm» in «Spout: 160 mm», not «60 mm» in «160 mm». */
function holdsRuns(runs: readonly string[], phrase: readonly string[]): boolean {
  if (phrase.length === 0) return false;
  return runs.some((_, start) => phrase.every((run, at) => runs[start + at] === run));
}

/**
 * A withheld feature's words still reach the page where a shown feature, a part sold separately, the summary, the name,
 * the type line, a key fact (its label and value read as one line) or an alt text prints them: each compared as runs of
 * letters and of digits (runsOf), the withheld feature's runs side by side in the place's. The same words in another
 * order («160 mm spout») are not caught. The digest stops, naming where, so that withholding is never half done.
 */
function checkWithheldWords(ctx: Context, key: string, withheld: readonly { readonly feature: string }[], places: readonly { readonly where: string; readonly text: string }[]): void {
  const read = places.map((place) => ({ ...place, runs: runsOf(place.text) }));
  withheld.forEach(({ feature }, at) => {
    const phrase = runsOf(feature);
    const place = read.find((candidate) => holdsRuns(candidate.runs, phrase));
    if (place !== undefined) refuse(ctx.files.site, `products.items["${key}"].withheldFeatures[${at}].feature`, `"${feature}" is withheld, but the product still shows its words in ${place.where}`);
  });
}

/**
 * What the product gains beyond its specs, where the sidecar shows it; `summary` is the English its page shows as its
 * summary, `others` the rest it shows. `printed` gives the features and parts shown as printed, which the cites check reads.
 */
export function productExtras(ctx: Context, product: CollectedProductEntry, index: number, summary: string, others: OtherShown): ProductExtras {
  const technical = productTechnical(ctx, product, index);
  const item = withheldFeatures(ctx, product);
  const withheld = item.withheld;
  const features = shownFeatures(
    ctx,
    product,
    summary,
    withheld.map((entry) => entry.feature),
  );
  // The parts a group of articles shows, heading and articles: off the separate list, each stated once (by the group, not
  // again by the summary), and each still read by the cites and withheld-words checks.
  const grouped = groupedParts(ctx, product, index);
  const shownInGroups = [...grouped.headings, ...grouped.articles.map((article) => article.text)];
  const parts = shownParts(ctx, product, index, summary, features, shownInGroups);
  grouped.headings.forEach((heading) => {
    if (printsWords(summary, heading, { anyCase: true })) {
      refuse(ctx.files.site, `products.separateGroups["${heading}"]`, `the summary of "${product.name}" states this heading of its group: the page would state it twice; give the product another summary`);
    }
  });
  grouped.articles.forEach(({ text, heading }) => {
    if (printsWords(summary, text, { anyCase: true })) {
      refuse(ctx.files.site, `products.separateGroups["${heading}"]`, `the summary of "${product.name}" states its article "${text}": the page would state it twice; give the product another summary`);
    }
  });
  checkWithheldWords(ctx, item.key, withheld, [
    ...features.map((text) => ({ where: `its feature "${text}"`, text })),
    ...parts.map((text) => ({ where: `its part sold separately "${text}"`, text })),
    ...shownInGroups.map((text) => ({ where: `its group of articles "${text}"`, text })),
    { where: "its summary", text: summary },
    { where: "its name", text: others.name },
    { where: "its type line", text: others.type },
    ...others.facts.map((fact) => ({ where: `its fact "${fact.label}"`, text: `${fact.label} ${fact.value}` })),
    ...others.alts.map((alt) => ({ where: `the alt text of ${alt.file}`, text: alt.text })),
  ]);
  const featureLines = inGreek(ctx, features);
  const partLines = inGreek(ctx, parts);
  return {
    fields: {
      ...(technical === undefined ? {} : { technical: technical.table }),
      ...(featureLines === undefined ? {} : { features: [...featureLines] }),
      ...(partLines === undefined ? {} : { scope: { included: [], separate: [...partLines], shown: [] } }),
    },
    printed: { features, separate: [...parts, ...shownInGroups] },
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
