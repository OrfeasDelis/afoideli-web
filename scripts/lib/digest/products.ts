// A product family's products (taps, sanitary ware, radiators…): each collected product becomes its own product record of
// the collection, named and coded as printed. Its type, description and file titles are printed English, so each takes its
// Greek from the sidecar's glossary, and the digest stops on one it has none for. Each printed label of its specs lands
// on a field of its family (scraping/schemas/categories.json, through the sidecar's products.specs), shown under the
// field's label or the sidecar's, in the family's order, or is left out with the reason; a value keeps its printed form
// unless the glossary gives its Greek exactly. The sidecar may shorten a type line to the part the source prints, select
// whole sentences of the description as the summary, choose the slug and the card, and leave labels out per product, or a
// code the collector read short, with the reason in the product's `unknown`. A spec printed without a label cannot be named
// on the page: it is left out, and the record's `unknown` says so.
import type { z } from "zod";
import { DOWNLOAD_TYPES } from "../../../lib/content/constants.ts";
import type { ProductUse } from "../../../lib/content/constants.ts";
import type { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { fitInside } from "./measure.ts";
import { lowerFirst, slugify } from "./names.ts";
import { documentPath, greek, listed, ownEntry, picturePath, type Context, type FamilyField } from "./context.ts";
import { imageRights, MAX_SIDE, pictureJob, type PictureJob } from "./media.ts";
import { optionName, optionNamesNote, provedImage } from "./range.ts";
import { checkProductExtras, productExtras } from "./product-extras.ts";
import { citedSources } from "./cites.ts";
import { checkFinishGroups, inGroups, withheldFinishNotes } from "./finish-groups.ts";
import { checkFinishSwatches, finishSwatch, finishSwatchJobs } from "./finish-swatches.ts";
import { articleSwatchJobs, checkSeparateGroups, withArticles } from "./separate-groups.ts";
import type { CollectedDocumentEntry, CollectedProductEntry, ProductItemSidecar } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { lookAlikeNote, lookAlikesOf, sentenceCaseProblem, transcriptionNote, type LookAlike } from "./sentence-case.ts";
import { checkCopy, checkWords, escapeRegExp, nbsp, printedText, textValue, typeset, unprintedSentence, type Words } from "./text.ts";
import { greekWords, wordsNote } from "./words.ts";

type SiteProduct = z.output<typeof ProductSchema>;
type Download = SiteProduct["downloads"][number];
type Source = SiteProduct["sources"][number];
type KeyFact = SiteProduct["keyFacts"][number];

/**
 * The record's `unknown` sentence for a product whose maker prints no description: by the owner's decision it has no
 * summary line.
 */
export const NO_DESCRIPTION = "The maker prints no description of this product, so it has no summary line (S-03).";
const CODE = { el: "Κωδικός", en: "Code" } as const;
const REVIEW =
  "The source prints no Greek: the Greek of this record's type, description, labels and values translates the printed English (data/site.json) and awaits the owner's review.";
/** The same for a product whose description the source prints in Greek (Zebis, for one): only the rest is translated. */
const REVIEW_GREEK_DESCRIPTION =
  "The source prints this record's description in Greek; the Greek of its type, labels and values translates the printed English (data/site.json) and awaits the owner's review.";

/** A request-only download of a printed document: its type from the file's extension, no file until rights are cleared. */
export function requestDownload(ctx: Context, document: CollectedDocumentEntry, label: Download["label"], field: string): Download {
  const extension = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(document.file ?? document.url ?? "")?.[1]?.toUpperCase() ?? "";
  const type = DOWNLOAD_TYPES.find((known) => known === extension) ?? refuse(ctx.files.collected, field, `"${document.title}" is not a file of a type the site lists (${DOWNLOAD_TYPES.join(", ")})`);
  return { label, type, sizeBytes: null, languages: [], source: ctx.brand.legal ?? ctx.brand.name, status: "request", file: null };
}

const isWeb = (address: string | null | undefined): address is string => /^https?:\/\//.test(address ?? "");

/** The sidecar's entry for a product: by its printed code, else its name. */
interface ItemMatch {
  readonly key: string;
  readonly item: ProductItemSidecar | undefined;
}

function itemOf(ctx: Context, product: CollectedProductEntry): ItemMatch {
  const items = ctx.site.products?.items ?? {};
  const key = product.code != null && ownEntry(items, product.code) !== undefined ? product.code : product.name;
  return { key, item: ownEntry(items, key) };
}

/** A printed value as a key fact keeps it: the glossary's Greek when the glossary has it exactly, else as printed. */
function valueOf(ctx: Context, value: string): KeyFact["value"] {
  const own = ownEntry(ctx.site.glossary, value);
  return own === undefined ? nbsp(value) : textValue({ el: nbsp(own), en: nbsp(value) });
}

/**
 * A printed value whose label the sidecar marks `words: true`: the glossary's Greek when it has the whole value, else
 * the site's word list's Greek for the words it prints; and the forms translated, for the unknown.
 */
function wordedValueOf(ctx: Context, value: string): { readonly value: KeyFact["value"]; readonly words: readonly string[] } {
  if (ownEntry(ctx.site.glossary, value) !== undefined) return { value: valueOf(ctx, value), words: [] };
  const glossed = greekWords(value);
  return { value: textValue({ el: nbsp(glossed.el), en: nbsp(value) }), words: glossed.words };
}

interface Fact {
  readonly order: number;
  readonly at: number;
  readonly key: string;
  readonly fact: KeyFact;
  readonly printed: string;
  readonly words: readonly string[];
}

/** A key fact with the family field it stands on. */
interface KeyedFact {
  /** Its place among the product's printed specs. */
  readonly at: number;
  readonly words: readonly string[];
  readonly key: string;
  readonly fact: KeyFact;
}

/** The product's labelled specs as key facts: each on its family's field, in the family's order, or left out. */
function specFacts(ctx: Context, product: CollectedProductEntry, index: number, item: { readonly key: string; readonly item: ProductItemSidecar | undefined }): readonly KeyedFact[] {
  const field = `products[${index}]`;
  const family: readonly FamilyField[] = ctx.input.families[ctx.site.category] ?? [];
  const targets = ctx.site.products?.specs ?? {};
  const leaveOut = item.item?.leaveOut ?? [];
  const labels = product.specs.flatMap((spec) => (spec.label === null ? [] : [spec.label]));
  leaveOut.forEach((label, at) => {
    if (!labels.includes(label)) refuse(ctx.files.site, `products.items["${item.key}"].leaveOut[${at}]`, `"${label}" is not a printed label of this product (${listed(labels)})`);
  });
  const facts = product.specs.flatMap((spec, at): readonly Fact[] => {
    if (spec.label === null || leaveOut.includes(spec.label)) return [];
    const target = ownEntry(targets, spec.label) ?? refuse(ctx.files.site, "products.specs", `no entry for the printed label "${spec.label}" (${field}.specs[${at}]); give it a field of ${ctx.site.category}, or leaveOut with the reason`);
    if ("leaveOut" in target) return [];
    const order = family.findIndex((entry) => entry.key === target.key);
    const own = family[order] ?? refuse(ctx.files.site, `products.specs["${spec.label}"].key`, `"${target.key}" is not a field of ${ctx.site.category} (${listed(family.map((entry) => entry.key))})`);
    const label = target.label ?? { el: own.el, en: own.en };
    const shown = target.words === true ? wordedValueOf(ctx, spec.value) : { value: valueOf(ctx, spec.value), words: [] };
    return [{ order, at, key: target.key, fact: { label, value: shown.value }, printed: spec.value, words: shown.words }];
  });
  const byLabel = facts.reduce<ReadonlyMap<string, readonly Fact[]>>((map, fact) => new Map([...map, [fact.fact.label.en, [...(map.get(fact.fact.label.en) ?? []), fact]]]), new Map());
  for (const [label, same] of byLabel) {
    const values = [...new Set(same.map((fact) => fact.printed))];
    if (values.length > 1) refuse(ctx.files.site, `${field}.specs`, `"${label}" shows two values: ${listed(values)}; leave one out in products.items, or flag the conflict`);
  }
  const once = facts.filter((fact) => byLabel.get(fact.fact.label.en)?.[0] === fact);
  return [...once].sort((a, b) => a.order - b.order || a.at - b.at).map(({ at, key, fact, words }) => ({ at, key, fact, words }));
}

type CardFact = NonNullable<SiteProduct["cardFacts"]>[number];

/** A key fact as a card states it: «label: value», in each language. */
function cardFact({ label, value }: KeyFact): CardFact {
  const words = value === null ? { el: "", en: "" } : typeof value === "string" ? { el: value, en: value } : value;
  return { el: `${label.el}: ${words.el}`, en: `${label.en}: ${words.en}` };
}

/** The card facts of a product: its key facts on the fields the sidecar's products.cardFacts names, in the key facts' order. */
function cardFactsOf(ctx: Context, keyed: readonly KeyedFact[]): readonly CardFact[] {
  const keys = ctx.site.products?.cardFacts ?? [];
  return keyed.filter((entry) => keys.includes(entry.key)).map((entry) => cardFact(entry.fact));
}

/**
 * Each field products.cardFacts names is a field of the family that some product states, and not alike on every product
 * that states it: a fact every product shares tells none apart.
 */
function checkCardFacts(ctx: Context, keyed: readonly (readonly KeyedFact[])[]): void {
  const family: readonly FamilyField[] = ctx.input.families[ctx.site.category] ?? [];
  (ctx.site.products?.cardFacts ?? []).forEach((key, at) => {
    const field = `products.cardFacts[${at}]`;
    if (!family.some((entry) => entry.key === key)) refuse(ctx.files.site, field, `"${key}" is not a field of ${ctx.site.category} (${listed(family.map((entry) => entry.key))})`);
    const values = keyed.flatMap((facts) => facts.filter((entry) => entry.key === key).map((entry) => JSON.stringify(entry.fact.value)));
    if (values.length === 0) refuse(ctx.files.site, field, `no product states "${key}"`);
    if (new Set(values).size < 2) refuse(ctx.files.site, field, `every product states "${key}" alike, so it tells none apart`);
  });
}

/** A file's title: the part of the collected title the sidecar names (the collector's remark left off), else the collected title. */
function documentTitle(ctx: Context, collected: string): string {
  const shown = ownEntry(ctx.site.products?.documentTitles ?? {}, collected);
  if (shown === undefined) return collected;
  if (!collected.includes(shown)) refuse(ctx.files.site, `products.documentTitles["${collected}"]`, `"${shown}" is not part of the collected title`);
  return shown;
}

/** Whether the product prints its description in Greek (Zebis, for one), its English elsewhere. */
function printsGreek(product: CollectedProductEntry): boolean {
  return product.description != null && (product as Readonly<Record<string, unknown>>).descriptionLang === "el";
}

/** A description printed in Greek: the summary is it, and the English the product prints where the sidecar's path says. */
function greekDescription(ctx: Context, product: CollectedProductEntry, description: string): SiteProduct["summary"] {
  const path = ctx.site.products?.englishDescription;
  if (path === undefined) refuse(ctx.files.site, "products.englishDescription", `collected.json prints the description of "${product.name}" in Greek; name the path of its printed English`);
  const value = path.split(".").reduce<unknown>((node, key) => (node !== null && typeof node === "object" ? (node as Readonly<Record<string, unknown>>)[key] : undefined), product);
  const lines = Array.isArray(value) ? value.filter((line): line is string => typeof line === "string" && line.trim() !== "") : typeof value === "string" && value.trim() !== "" ? [value] : [];
  if (lines.length === 0) refuse(ctx.files.collected, `products["${product.name}"].${path}`, "prints no English for the Greek description");
  return typeset({ el: description, en: lines.join(" · ") });
}

/**
 * The summary: the sidecar's selection of whole printed sentences (or of the type line as the record shows it, set in
 * sentence case where the sidecar's typeLines say, which is checked against the print), else the printed description
 * with the glossary's Greek.
 */
function summaryOf(ctx: Context, product: CollectedProductEntry, index: number, item: { readonly key: string; readonly item: ProductItemSidecar | undefined }, shownType: string): SiteProduct["summary"] {
  const printed = printedText(ctx);
  const chosen = item.item?.summary;
  if (chosen !== undefined) {
    const field = `products.items["${item.key}"].summary`;
    const texts = [product.description ?? "", product.name, product.type, shownType, ...product.specs.map((spec) => spec.value)].join(" ");
    const stray = unprintedSentence(chosen.en, texts);
    if (stray !== null) refuse(ctx.files.site, `${field}.en`, `"${stray}" is not a sentence of the printed description, name, type or specs of this product`);
    checkCopy(ctx, field, chosen, printed);
    return typeset(chosen);
  }
  const description = product.description ?? null;
  if (description === null) return null;
  if (printsGreek(product)) return greekDescription(ctx, product, description);
  const prestige = /\b(premium|luxury|luxurious|exclusive|exclusivity)\b/i.exec(description);
  if (prestige !== null) {
    refuse(ctx.files.collected, `products[${index}].description`, `"${prestige[0].toLowerCase()}" describes prestige; select a summary in products.items of data/site.json`);
  }
  const el = greek(ctx, description);
  checkWords(ctx, `glossary["${description.slice(0, 40)}…"]`, el, printed);
  return typeset({ el, en: description });
}

/**
 * A transcription in sentence case, checked in each language against the words it transcribes; the digest stops on one
 * that differs.
 */
function checkCased(ctx: Context, field: string, printed: Words, cased: Words): void {
  for (const lang of ["el", "en"] as const) {
    const problem = sentenceCaseProblem(printed[lang], cased[lang]);
    if (problem !== null) refuse(ctx.files.site, `${field}.${lang}`, problem);
  }
}

/** What the record shows of a text the sidecar may set in sentence case, and the Latin capitals its transcription wrote as Greek. */
interface Shown<T> {
  readonly value: T;
  readonly cased: boolean;
  readonly lookAlikes: readonly LookAlike[];
}

/** The type line: the printed English with the glossary's Greek, or the sidecar's sentence case of both (products.typeLines). */
function typeLineOf(ctx: Context, typeEn: string): Shown<Words> {
  const printed = { el: greek(ctx, typeEn), en: typeEn };
  const cased = ownEntry(ctx.site.products?.typeLines ?? {}, typeEn);
  if (cased === undefined) return { value: printed, cased: false, lookAlikes: [] };
  checkCased(ctx, `products.typeLines["${typeEn}"]`, printed, cased);
  return { value: cased, cased: true, lookAlikes: lookAlikesOf(printed, cased) };
}

/** A printed code as a whole code: no letter or digit right before or after it. */
const wholeCode = (code: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(code)}(?![\\p{L}\\p{N}])`, "gu");

/**
 * The printed text less the codes the sidecar withholds while the maker's sources disagree: each must be printed in one
 * language at least, and the sentence case may show none of them; what the transcription is then checked against.
 */
function lessWithheld(ctx: Context, item: ItemMatch, printed: Words, cased: Words): Words {
  const withheld = item.item?.withheldCodes ?? [];
  const field = `products.items["${item.key}"].withheldCodes`;
  withheld.forEach(({ code }, at) => {
    if (!wholeCode(code).test(printed.el) && !wholeCode(code).test(printed.en)) refuse(ctx.files.site, `${field}[${at}]`, `«${code}» is printed in neither language of the description`);
    if (wholeCode(code).test(cased.el) || wholeCode(code).test(cased.en)) refuse(ctx.files.site, `${field}[${at}]`, `the sentence case still shows «${code}»`);
  });
  const less = (text: string): string => withheld.reduce((rest, { code }) => rest.replace(wholeCode(code), ""), text);
  return { el: less(printed.el), en: less(printed.en) };
}

/** The summary: the printed one (summaryOf), or the sidecar's sentence case of it (products.items[].sentenceCase). */
function shownSummary(ctx: Context, product: CollectedProductEntry, index: number, item: ItemMatch, shownType: string): Shown<SiteProduct["summary"]> {
  const cased = item.item?.sentenceCase;
  const field = `products.items["${item.key}"].sentenceCase`;
  if (cased !== undefined && item.item?.summary !== undefined) refuse(ctx.files.site, field, "give the summary's selection or its sentence case, not both");
  if (cased === undefined && (item.item?.withheldCodes.length ?? 0) > 0) {
    refuse(ctx.files.site, `products.items["${item.key}"].withheldCodes`, "a code is withheld only from a description the sidecar sets in sentence case");
  }
  const printed = summaryOf(ctx, product, index, item, shownType);
  if (cased === undefined) return { value: printed, cased: false, lookAlikes: [] };
  if (printed === null) refuse(ctx.files.site, field, "the product prints no description to set in sentence case");
  const shown = lessWithheld(ctx, item, printed, cased);
  checkCased(ctx, field, shown, cased);
  checkCopy(ctx, field, cased, printedText(ctx));
  return { value: typeset(cased), cased: true, lookAlikes: lookAlikesOf(shown, cased) };
}

/** The record's `unknown` sentences for what the sidecar set in sentence case: none when it set nothing. */
function transcriptionNotes(type: Shown<Words>, summary: Shown<SiteProduct["summary"]>): readonly string[] {
  const found = [...type.lookAlikes, ...summary.lookAlikes];
  const once = found.filter((pair, index) => found.findIndex((other) => other.printed === pair.printed) === index);
  return [transcriptionNote(type.cased, summary.cased), lookAlikeNote(once)].filter((line): line is string => line !== null);
}

/** The words of the printed English that name each use: a use the sidecar lists must be one its type line names. */
const USE_WORDS: Readonly<Record<ProductUse, RegExp>> = {
  basin: /basin/iu,
  bidet: /bidet/iu,
  shower: /shower|hydrobrush|slide rail/iu,
  bath: /\bbath(?!room)/iu,
  kitchen: /kitchen|\bsink/iu,
};

/** The names of a product's finish parts the sidecar gives: as many as its finishes' parts, each printed in its own text. */
function finishPartsOf(ctx: Context, product: CollectedProductEntry, item: ItemMatch): SiteProduct["finishParts"] {
  const given = item.item?.finishParts;
  if (given === undefined) return undefined;
  const field = `products.items["${item.key}"].finishParts`;
  const counts = [...new Set(product.finishes.map((finish) => finish.name.split(" / ").length))];
  const [count] = counts;
  if (counts.length !== 1 || count === undefined || count < 2) refuse(ctx.files.site, field, "the product's finishes are not named in parts alike («A / B»)");
  if (given.names.length !== count) refuse(ctx.files.site, `${field}.names`, `${given.names.length} ${given.names.length === 1 ? "name" : "names"} for finishes of ${count} parts`);
  const text = [product.type, product.description ?? "", ...product.specs.flatMap((spec) => (spec.label === null ? [] : [spec.label]))].join(" ").toLowerCase();
  given.names.forEach((name, at) => {
    if (!text.includes(name.en.toLowerCase())) refuse(ctx.files.site, `${field}.names[${at}]`, `"${name.en}" is printed nowhere in this product's type, description or spec labels`);
  });
  return given.names.map((name) => typeset(name));
}

/** The uses a product lists: its item's own, else its printed type line's; each a use that line names. */
function usesOf(ctx: Context, product: CollectedProductEntry, item: ItemMatch): readonly ProductUse[] | undefined {
  const own = item.item?.use;
  const uses = own ?? ownEntry(ctx.site.products?.uses ?? {}, product.type);
  const field = own === undefined ? `products.uses["${product.type}"]` : `products.items["${item.key}"].use`;
  const unnamed = uses?.find((use) => !USE_WORDS[use].test(product.type));
  if (unnamed !== undefined) refuse(ctx.files.site, field, `the printed type "${product.type}" names no ${unnamed}`);
  return uses;
}

type Confirmation = Extract<NonNullable<ProductItemSidecar["code"]>, { confirmed: unknown }>["confirmed"];

/** A code the owner confirmed against one of the product's printed files: the code, and the source that cites it. */
function confirmedCode(ctx: Context, product: CollectedProductEntry, key: string, confirmed: Confirmation): { readonly code: string; readonly source: Source } {
  const files = product.documents.flatMap((document) => (document.file == null ? [] : [document.file]));
  const sheet = product.documents.find((document) => document.file === confirmed.document);
  if (sheet === undefined) refuse(ctx.files.site, `products.items["${key}"].code.confirmed.document`, `"${confirmed.document}" is not a printed file of this product (${listed(files)})`);
  return {
    code: confirmed.code,
    source: {
      label: `The owner's confirmation of the code ${confirmed.code} against the printed sheet «${sheet.title}», on ${confirmed.date}`,
      file: documentPath(ctx, confirmed.document),
      page: confirmed.page,
    },
  };
}

/** A product's address after the collection's (or the sidecar's prefix): its item's slug, else its shown code, else its name. */
function productSlug(ctx: Context, product: CollectedProductEntry): string {
  const item = itemOf(ctx, product);
  const entry = item.item?.code;
  const code = entry !== undefined && "confirmed" in entry ? entry.confirmed.code : entry !== undefined && "leaveOut" in entry ? null : (product.code ?? null);
  return `${ctx.site.products?.slugPrefix ?? ctx.site.slug}-${item.item?.slug ?? slugify(code ?? product.name)}`;
}

/**
 * The pictures the sidecar keeps off a product: each one collected.json gives the product, seen not to show it. The
 * digest stops on one the product does not have.
 */
function untiedPictures(ctx: Context, product: CollectedProductEntry, item: ItemMatch): ReadonlySet<string> {
  const entries = item.item?.untied ?? [];
  entries.forEach((entry, at) => {
    if (!product.images.some((image) => image.file === entry.image)) {
      refuse(ctx.files.site, `products.items["${item.key}"].untied[${at}].image`, `"${entry.image}" is not a picture of this product`);
    }
  });
  return new Set(entries.map((entry) => entry.image));
}

/** A file's own name, after its folders: what a maker's file name prints. */
const fileName = (file: string): string => file.slice(file.lastIndexOf("/") + 1);

/** A text's words in lower case, split at anything but a letter or a digit: what a role is checked against. */
const wordsOf = (text: string): readonly string[] => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word !== "");

type GalleryImage = SiteProduct["gallery"][number];

/** Each picture the sidecar captions is one the product shows; the digest stops on any other. */
function checkCaptioned(ctx: Context, item: ItemMatch, shown: CollectedProductEntry["images"]): void {
  for (const file of Object.keys(item.item?.captions ?? {})) {
    if (!shown.some((image) => image.file === file)) refuse(ctx.files.site, `products.items["${item.key}"].captions["${file}"]`, `"${file}" is not a picture this product shows`);
  }
}

/**
 * The caption the sidecar gives a picture (by the owner's decision, room photographs in a product's own gallery, as
 * Flaminia App's seats have, are captioned by role): «role: name» for each product it shows, joined by « · », in each
 * language; none where it gives none. Each product is one of collected.json, named as printed, whose printed code the
 * picture's file name prints; each role's English is words of that product's printed type line, and no role is worded as
 * prestige. The digest stops on any other.
 */
function captionOf(ctx: Context, item: ItemMatch, file: string): Pick<GalleryImage, "caption"> {
  const given = ownEntry(item.item?.captions ?? {}, file);
  if (given === undefined) return {};
  const field = `products.items["${item.key}"].captions["${file}"]`;
  const rows = given.shows.map((row, at) => {
    const place = `${field}.shows[${at}]`;
    const product = ctx.collected.products.find((candidate) => candidate.code === row.product || candidate.name === row.product);
    if (product === undefined) refuse(ctx.files.site, `${place}.product`, `no product of collected.json has the code or name "${row.product}"`);
    if (product.code == null) refuse(ctx.files.site, `${place}.product`, `"${row.product}" prints no code for the file name to name`);
    if (!wholeCode(product.code).test(fileName(file))) refuse(ctx.files.site, `${place}.product`, `the file name «${fileName(file)}» does not print the code «${product.code}»`);
    const typeWords = wordsOf(product.type);
    if (!wordsOf(row.role.en).every((word) => typeWords.includes(word))) refuse(ctx.files.site, `${place}.role.en`, `"${row.role.en}" is not words of the printed type "${product.type}"`);
    checkCopy(ctx, `${place}.role`, row.role, printedText(ctx));
    return { role: row.role, name: product.name };
  });
  const line = (lang: "el" | "en"): string => rows.map((row) => `${row.role[lang]}: ${row.name}`).join(" · ");
  return { caption: typeset({ el: line("el"), en: line("en") }) };
}

/**
 * Whether the sidecar says the product's finishes are its own, so that none takes the picture of a collection option of
 * the same name; the digest stops where no finish shares such a name, so the word never outlives its need.
 */
function hasOwnFinishes(ctx: Context, product: CollectedProductEntry, item: ItemMatch): boolean {
  if (item.item?.ownFinishes === undefined) return false;
  if (!product.finishes.some((finish) => provedImage(ctx, finish.name) !== null)) {
    refuse(ctx.files.site, `products.items["${item.key}"].ownFinishes`, "no finish of this product is named like an option of the collection with a picture");
  }
  return true;
}

/**
 * The finishes whose own picture is a sample of their material (products.finishSamples; Inda's Testadura, for one),
 * each with that picture's file, which becomes its swatch; none unless the sidecar says so. Each picture is one collected.json
 * marks as a swatch: the digest stops on any other.
 */
function finishSamples(ctx: Context, item: ItemMatch, shown: CollectedProductEntry["images"]): ReadonlyMap<string, string> {
  if (ctx.site.products?.finishSamples !== true) return new Map();
  return new Map(
    (item.item?.finishImages ?? []).map((entry, at) => {
      const kind = shown.find((image) => image.file === entry.image)?.kind ?? null;
      if (kind !== "swatch") {
        refuse(ctx.files.site, `products.items["${item.key}"].finishImages[${at}].image`, `"${entry.image}" is not a swatch in collected.json (its kind is "${kind ?? "none"}"); a finish's sample is`);
      }
      return [entry.finish, entry.image] as const;
    }),
  );
}

/** The products a source says go with this one (TERRE's shelves, rails and thermostats, for one), by their address. */
function relatedOf(ctx: Context, item: ItemMatch): SiteProduct["related"] {
  const listed = item.item?.related ?? [];
  if (listed.length === 0) return undefined;
  return listed.map((entry, at) => {
    const other = ctx.collected.products.find((candidate) => candidate.code === entry.product || candidate.name === entry.product);
    if (other === undefined) refuse(ctx.files.site, `products.items["${item.key}"].related[${at}].product`, `no product of collected.json has the code or name "${entry.product}"`);
    return { type: "product" as const, id: productSlug(ctx, other) };
  });
}

function mapProduct(
  ctx: Context,
  product: CollectedProductEntry,
  index: number,
  sources: readonly Source[],
): { readonly record: SiteProduct; readonly jobs: readonly PictureJob[]; readonly keyed: readonly KeyedFact[] } {
  const field = `products[${index}]`;
  const products = ctx.site.products ?? refuse(ctx.files.site, "products", "give products.imageMode");
  const item = itemOf(ctx, product);
  const codeEntry = item.item?.code;
  const codeLeftOut = codeEntry !== undefined && "leaveOut" in codeEntry ? codeEntry.leaveOut : undefined;
  if (codeLeftOut !== undefined && product.code == null) refuse(ctx.files.site, `products.items["${item.key}"].code`, "this product prints no code");
  const confirmation = codeEntry !== undefined && "confirmed" in codeEntry ? confirmedCode(ctx, product, item.key, codeEntry.confirmed) : null;
  const code = confirmation?.code ?? (codeLeftOut === undefined ? (product.code ?? null) : null);
  const slug = productSlug(ctx, product);
  const typeEn = item.item?.type ?? product.type;
  if (!product.type.includes(typeEn)) refuse(ctx.files.site, `products.items["${item.key}"].type`, `"${typeEn}" is not in the printed type "${product.type}"`);
  const typeLine = typeLineOf(ctx, typeEn);
  const type = typeLine.value;
  const summary = shownSummary(ctx, product, index, item, type.en);
  const unlabelled = product.specs.filter((spec) => spec.label === null).map((spec) => spec.value);
  const kinds = products.imageKinds;
  const untied = untiedPictures(ctx, product, item);
  const ownFinishes = hasOwnFinishes(ctx, product, item);
  const shown = product.images.filter((image) => (kinds === undefined || kinds.includes(image.kind ?? "")) && !untied.has(image.file));
  checkCaptioned(ctx, item, shown);
  const alt = { el: `${product.name}, ${lowerFirst(type.el)}`, en: `${product.name}, ${lowerFirst(type.en)}` };
  const gallery = shown.map((image, at) => {
    if (image.width == null || image.height == null) refuse(ctx.files.collected, `${field}.images[${at}]`, `${image.file} has no pixel size`);
    // A dimensioned drawing (cut from the maker's data sheet) says so, so that no one reads it as a photograph.
    const drawing = image.kind === "drawing" ? { el: `${alt.el}: διαστασιολογημένο σχέδιο`, en: `${alt.en}: dimensioned drawing` } : alt;
    // The sidecar's own words for a picture it has seen, where the generic line would not say what it shows.
    const own = ownEntry(item.item?.alts ?? {}, image.file);
    return {
      src: picturePath(ctx, image.file, slug),
      ...fitInside(image.width, image.height, MAX_SIDE),
      alt: own === undefined ? drawing : typeset(own),
      ...captionOf(ctx, item, image.file),
      ...imageRights(ctx, image),
    };
  });
  const finishImages = new Map(
    (item.item?.finishImages ?? []).map((entry, at) => {
      const at_ = `products.items["${item.key}"].finishImages[${at}]`;
      if (!product.finishes.some((finish) => finish.name === entry.finish)) refuse(ctx.files.site, `${at_}.finish`, `"${entry.finish}" is not a finish of this product`);
      const picture = shown.findIndex((image) => image.file === entry.image);
      if (picture === -1) refuse(ctx.files.site, `${at_}.image`, `"${entry.image}" is not a picture this product shows`);
      return [entry.finish, picture] as const;
    }),
  );
  const samples = finishSamples(ctx, item, shown);
  const related = relatedOf(ctx, item);
  const cardFile = item.item?.card;
  const cardAt = cardFile === undefined ? 0 : shown.findIndex((image) => image.file === cardFile);
  if (cardAt === -1) refuse(ctx.files.site, `products.items["${item.key}"].card`, `"${cardFile}" is not a photograph this product shows`);
  const keyed = specFacts(ctx, product, index, item);
  // A product's own technical table and printed features, where the sidecar shows them (product-extras.ts).
  const extras = productExtras(ctx, product, index, summary.value?.en ?? "", {
    name: product.name,
    type: type.en,
    alts: shown.map((image, at) => ({ file: image.file, text: gallery[at]?.alt.en ?? "" })),
    facts: keyed.map(({ fact }) => ({ label: fact.label.en, value: fact.value === null ? "" : typeof fact.value === "string" ? fact.value : fact.value.en })),
  });
  const unknown = [
    ...(product.description == null && item.item?.summary === undefined ? [NO_DESCRIPTION] : []),
    ...(unlabelled.length === 0 ? [] : [`${unlabelled.length} printed ${unlabelled.length === 1 ? "value has" : "values have"} no label and ${unlabelled.length === 1 ? "is" : "are"} not shown: ${unlabelled.join(", ")}`]),
    ...(codeLeftOut === undefined ? [] : [codeLeftOut]),
    ...(item.item?.unknown ?? []),
    ...(item.item?.untied ?? []).map((entry) => entry.note),
    ...withheldFinishNotes(ctx, product),
    ...[...new Set((item.item?.withheldCodes ?? []).map((entry) => entry.note))],
    ...optionNamesNote(ctx, product.finishes.map((finish) => finish.name)),
    ...transcriptionNotes(typeLine, summary),
    ...wordsNote("its facts give", [...new Set(keyed.flatMap((entry) => entry.words))]),
    ...extras.unknown,
    ...(ctx.site.variantProducts?.unknown ?? []),
    ...(ctx.site.copy.greek === "translated" ? [printsGreek(product) ? REVIEW_GREEK_DESCRIPTION : REVIEW] : []),
  ];
  const flags = item.item?.flags ?? [];
  const uses = usesOf(ctx, product, item);
  const parts = finishPartsOf(ctx, product, item);
  const cardFacts = cardFactsOf(ctx, keyed);
  const record: SiteProduct = {
    id: slug,
    slug,
    status: ctx.brand.status,
    sources: [
      ...(isWeb(product.pageUrl) ? [{ label: `${ctx.collected.brand.name}, website`, file: null, url: product.pageUrl, retrieved: product.retrieved ?? ctx.collected.retrieved }] : sources),
      ...(confirmation === null ? [] : [confirmation.source]),
      ...extras.sources,
      ...citedSources(ctx, product, index, {
        specs: keyed.map((entry) => entry.at),
        features: extras.printed.features,
        separate: extras.printed.separate,
      }),
    ],
    ...(unknown.length === 0 ? {} : { unknown }),
    ...(flags.length === 0 ? {} : { flags: [...flags] }),
    name: product.name,
    brand: ctx.brand.slug,
    collection: ctx.site.slug,
    category: ctx.site.category,
    type,
    ...(uses === undefined ? {} : { use: [...uses] }),
    summary: summary.value,
    ...(parts === undefined ? {} : { finishParts: parts }),
    formats: [],
    formatLegend: [],
    // Each finish once, or once in every group its page prints it in where the sidecar asks (finish-groups.ts); then the
    // articles of its parts sold separately that the sidecar groups, each an option of its group (separate-groups.ts).
    finishes: [
      ...withArticles(
        ctx,
        product,
        index,
        inGroups(
          ctx,
          product,
          product.finishes.map((finish) => {
            const sample = samples.get(finish.name);
            const proved = ownFinishes ? null : provedImage(ctx, finish.name);
            // A finish no option of the collection names may take the sidecar's picture (finish-swatches.ts).
            const own = finishSwatch(ctx, finish.name);
            const option = {
              id: slugify(finish.name),
              name: optionName(ctx, finish.name),
              swatch: sample !== undefined ? picturePath(ctx, sample, slug) : own ?? (proved === null ? null : picturePath(ctx, proved)),
              status: "documented" as const,
              ...(finish.code == null || finish.code === finish.name ? {} : { note: { el: finish.code, en: finish.code } }),
              ...(finishImages.has(finish.name) ? { image: finishImages.get(finish.name) } : {}),
            };
            return [finish.name, option] as const;
          }),
        ),
      ),
    ],
    keyFacts: [...(code === null ? [] : [{ label: { ...CODE }, value: code }]), ...keyed.map((entry) => entry.fact)],
    ...(cardFacts.length === 0 ? {} : { cardFacts: [...cardFacts] }),
    ...extras.fields,
    downloads: product.documents.map((document, at) => {
      const title = documentTitle(ctx, document.title);
      return requestDownload(ctx, document, { el: greek(ctx, title), en: title }, `${field}.documents[${at}]`);
    }),
    enquiry: { types: [...ctx.site.enquiry] },
    gallery,
    media: { card: gallery[cardAt] ?? { src: null, width: null, height: null, alt, rights: "review" } },
    imageMode: item.item?.imageMode ?? products.imageMode,
    ...(related === undefined ? {} : { related }),
  };
  return { record, jobs: shown.map((image) => pictureJob(ctx, image.file, slug, image)), keyed };
}

export interface ProductParts {
  readonly products: readonly SiteProduct[];
  readonly jobs: readonly PictureJob[];
}

export function mapProducts(ctx: Context, sources: readonly Source[]): ProductParts {
  const { products } = ctx.collected;
  // Before the early return, so that a sidecar asking for a product table or features where no product is collected stops.
  checkProductExtras(ctx);
  checkFinishGroups(ctx);
  checkFinishSwatches(ctx);
  checkSeparateGroups(ctx);
  if (products.length === 0) return { products: [], jobs: [] };
  if (ctx.site.products === undefined) refuse(ctx.files.site, "products", `collected.json holds ${products.length} products; give products.imageMode`);
  const keys = new Set(products.flatMap((product) => [product.name, ...(product.code == null ? [] : [product.code])]));
  const stray = Object.keys(ctx.site.products.items).find((key) => !keys.has(key));
  if (stray !== undefined) refuse(ctx.files.site, `products.items["${stray}"]`, "no product of collected.json has this code or name");
  const titles = new Set(products.flatMap((product) => product.documents.map((document) => document.title)));
  const strayTitle = Object.keys(ctx.site.products.documentTitles).find((title) => !titles.has(title));
  if (strayTitle !== undefined) refuse(ctx.files.site, `products.documentTitles["${strayTitle}"]`, "no product file of collected.json has this title");
  const types = new Set(products.map((product) => product.type));
  const strayType = Object.keys(ctx.site.products.uses).find((type) => !types.has(type));
  if (strayType !== undefined) refuse(ctx.files.site, `products.uses["${strayType}"]`, `no product of collected.json prints the type "${strayType}"`);
  // A type line set in sentence case is one a product shows (its printed line, or the part its item keeps).
  const shownTypes = new Set(products.map((product) => itemOf(ctx, product).item?.type ?? product.type));
  const strayLine = Object.keys(ctx.site.products.typeLines).find((type) => !shownTypes.has(type));
  if (strayLine !== undefined) refuse(ctx.files.site, `products.typeLines["${strayLine}"]`, `no product of collected.json prints the type "${strayLine}"`);
  const mapped = products.map((product, index) => mapProduct(ctx, product, index, sources));
  checkCardFacts(ctx, mapped.map(({ keyed }) => keyed));
  const slugs = mapped.map(({ record }) => record.slug);
  const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
  if (twice !== undefined) refuse(ctx.files.collected, "products", `two products would both be ${twice}: their codes or names are the same`);
  return { products: mapped.map(({ record }) => record), jobs: [...mapped.flatMap(({ jobs }) => jobs), ...finishSwatchJobs(ctx), ...articleSwatchJobs(ctx)] };
}
