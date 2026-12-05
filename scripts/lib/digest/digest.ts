// The digest step, pure (scraping/README.md, "From collected.json to a site record"): a collection folder's collected.json,
// its sidecar data/site.json and its brand's brand.json become the site's collection record, the brand record, a product
// record per collected product, and the pictures to write. No supplier is named here: everything a supplier differs by is
// in its sidecars. Nothing is added to what the source prints; anything the digest cannot carry whole stops it, naming
// the file and the field, so a person fixes the sidecar or the collector's file instead of a page showing less or more.
import type { z } from "zod";
import type { BrandSchema, CollectionSchema, ProductSchema } from "../../../lib/content/schemas/records.ts";
import { contextOf, documentName, documentPath, listed, pageReference, type Context, type DigestInput } from "./context.ts";
import { brandRecordOf } from "./brand.ts";
import { distinct, sharedName } from "./cites.ts";
import { CHART_CAPTIONS_NOTE, mapCharts } from "./charts.ts";
import { mapDecorProducts } from "./decor-products.ts";
import { checkLeftOut } from "./leftout.ts";
import { checkUnnamed, leftOutProducts, withoutLeftOut } from "./left-out-products.ts";
import { mapMedia, uniqueJobs, type PictureJob } from "./media.ts";
import { relativePaths } from "./paths.ts";
import { mapProducts, requestDownload } from "./products.ts";
import { checkOptionNames, decorFacts, mapApplications, mapRange, optionNamesNote, printedFinishesDocument, sizeFact } from "./range.ts";
import { refuse } from "./schemas.ts";
import { checkSizeWords, sizeWordsNote } from "./size-words.ts";
import { mapCodes, mapConfigurations } from "./tables.ts";
import { mapTechnical, technicalNote } from "./technical.ts";
import { checkCopy, checkIntro, checkWords, printedText, textValue, typeset } from "./text.ts";
import { greekWords, wordsNote } from "./words.ts";

export type { DigestInput, FamilyField, TaxonomyCategory } from "./context.ts";

type SiteCollection = z.output<typeof CollectionSchema>;
type SiteBrand = z.output<typeof BrandSchema>;
type SiteProduct = z.output<typeof ProductSchema>;
type Source = SiteCollection["sources"][number];

export interface Digest {
  readonly collection: SiteCollection;
  readonly brand: SiteBrand;
  readonly products: readonly SiteProduct[];
  readonly pictures: readonly PictureJob[];
}

const DESIGNER = { el: "Σχεδιαστής", en: "Designer" } as const;

/** The site category and sub-category the sidecar names exist, and the slug begins with the brand's. */
function checkPlace(ctx: Context): void {
  const { site, input } = ctx;
  const category = input.taxonomy.find((entry) => entry.id === site.category);
  if (category === undefined) refuse(ctx.files.site, "category", `"${site.category}" is not a site category (${listed(input.taxonomy.map((entry) => entry.id))})`);
  if (site.sub !== null && !category.subs.some((sub) => sub.id === site.sub)) {
    refuse(ctx.files.site, "sub", `"${site.sub}" is not a sub-category of ${category.id} (${listed(category.subs.map((sub) => sub.id))})`);
  }
  if (!site.slug.startsWith(`${ctx.brand.slug}-`)) refuse(ctx.files.site, "slug", `"${site.slug}" must begin with "${ctx.brand.slug}-", the brand's slug and a hyphen`);
}

/** The record's name: the collection's as collected, or the sidecar's when collected.json prints it (a collector's remark removed). */
function recordName(ctx: Context): string {
  const chosen = ctx.site.name;
  if (chosen === undefined) return ctx.collected.collection.name;
  const { collection } = ctx.collected;
  const printed = [collection.name, ...collection.intro.map((text) => text.text), ...collection.features.map((text) => text.text), ...(ctx.site.select === undefined ? [] : [ctx.site.select.value])];
  if (!printed.some((text) => text.includes(chosen.use))) refuse(ctx.files.site, "name.use", `"${chosen.use}" is not printed in collected.json (the collection's name, introduction or features)`);
  return chosen.use;
}

interface PageRead {
  readonly file: string;
  readonly page: number;
  /** The field that makes the reference, for a refusal. */
  readonly field: string;
}

/**
 * The document pages the collection's copy draws on (collection.cites): each a page («file.pdf#page=n») of one of the
 * collection's documents, by its file's name or, supplied by hand, its title (documentName); the digest stops on any other.
 */
function copyCites(ctx: Context): readonly PageRead[] {
  const names = ctx.collected.collection.documents.flatMap((document) => {
    const name = documentName(document);
    return name === null ? [] : [name];
  });
  return (ctx.collected.collection.cites ?? []).map((cite, at) => {
    const field = `collection.cites[${at}]`;
    const found = pageReference(cite) ?? refuse(ctx.files.collected, field, `"${cite}" is not a document page («file.pdf#page=n»)`);
    if (!names.includes(found.file)) refuse(ctx.files.collected, field, `"${cite}" cites ${found.file}, which is not a document of the collection (${listed(names)})`);
    return { ...found, field };
  });
}

/**
 * Every "<file>#page=<n>" reference the collection's facts and copy make, by the name a document answers to
 * (documentName). A name two of the collection's documents answer to would give both its pages: the digest stops.
 */
function pagesRead(ctx: Context): ReadonlyMap<string, readonly number[]> {
  const { collection } = ctx.collected;
  const lists = { intro: collection.intro, features: collection.features, colours: collection.colours, finishes: collection.finishes, surfaces: collection.surfaces, sizes: collection.sizes, decors: collection.decors, technical: collection.technical, applications: collection.applications, images: collection.images };
  const references = Object.entries(lists).flatMap(([list, entries]) =>
    (entries as readonly { readonly sourceUrl?: string | null }[]).flatMap((entry, at) => {
      const found = pageReference(entry.sourceUrl);
      return found === null ? [] : [{ ...found, field: `collection.${list}[${at}].sourceUrl` }];
    }),
  );
  const all = [...references, ...copyCites(ctx)];
  all.forEach(({ file, field }) => {
    const answering = distinct(collection.documents.filter((document) => documentName(document) === file));
    if (answering.length > 1) refuse(ctx.files.collected, field, sharedName(file, answering));
  });
  return all.reduce((pages, { file, page }) => {
    const known = pages.get(file) ?? [];
    return new Map([...pages, [file, known.includes(page) ? known : [...known, page].sort((a, b) => a - b)]]);
  }, new Map<string, readonly number[]>());
}

const isWeb = (address: string | null | undefined): address is string => /^https?:\/\//.test(address ?? "");
const extensionOf = (address: string): string => /\.([a-z0-9]+)$/i.exec(address)?.[1]?.toUpperCase() ?? "";

/** Each withheld code is one a size or decor row prints. */
function checkWithheld(ctx: Context): void {
  const { sizes, decors } = ctx.collected.collection;
  const printed = new Set([...sizes.flatMap((row) => Object.values(row.codes)), ...decors.flatMap((decor) => [decor.code, ...Object.values(decor.codes)])]);
  ctx.site.withheld.forEach((entry, at) => {
    if (!printed.has(entry.code)) refuse(ctx.files.site, `withheld[${at}].code`, `"${entry.code}" is printed in no size or decor row`);
  });
}

/** « (PDF)» for a document whose address ends in a file extension, else nothing. */
function documentExtension(document: { readonly file?: string | null; readonly url?: string | null }): string {
  const extension = extensionOf((document.file ?? document.url ?? "").split(/[?#]/)[0] ?? "");
  return extension === "" ? "" : ` (${extension})`;
}

/**
 * The collection's sources: each collected document with the pages read, and the collection's web page. A document is
 * dated by the day its file was retrieved where collected.json gives one, else by the collection's. A document supplied
 * by hand, with no file and no address, is read by its title.
 */
function collectionSources(ctx: Context): readonly Source[] {
  const { collected } = ctx;
  const pages = pagesRead(ctx);
  const documents = collected.collection.documents.map((document): Source => {
    // A document supplied by hand, with no file and no address, is named by its title, as the facts cite it (documentName).
    const address = document.file ?? document.url ?? document.title;
    const extension = extensionOf(address.split(/[?#]/)[0] ?? "");
    // Its pages by the one name a cite finds it by; a document with an address and no file, which no one read, has none.
    const name = documentName(document);
    const read = name === null ? [] : (pages.get(name) ?? []);
    const where = read.length === 0 ? null : `${extension === "PDF" ? "PDF " : ""}${read.length === 1 ? "page" : "pages"} ${read.join(", ")}`;
    return {
      label: `${collected.brand.name}, ${document.title}${document.kind ? `, ${document.kind}` : ""}${extension === "" ? "" : ` (${extension})`}`,
      file: document.file == null ? null : documentPath(ctx, document.file),
      ...(isWeb(document.url) ? { url: document.url } : {}),
      ...(where === null ? {} : { page: where }),
      retrieved: document.retrieved ?? collected.retrieved,
    };
  });
  const page = collected.collection.pageUrl;
  const web: readonly Source[] = isWeb(page) ? [{ label: `${collected.brand.name}, website`, file: null, url: page, retrieved: collected.retrieved }] : [];
  const finishes = printedFinishesDocument(ctx);
  const finishSource: readonly Source[] =
    finishes === null || ctx.site.printedFinishes === undefined
      ? []
      : [
          {
            label: `${collected.brand.name}, ${finishes.document.title}${documentExtension(finishes.document)}: finishes`,
            file: documentPath(ctx, ctx.site.printedFinishes.document),
            ...(isWeb(finishes.document.url) ? { url: finishes.document.url } : {}),
            page: ctx.site.printedFinishes.page,
            retrieved: finishes.document.retrieved ?? collected.retrieved,
          },
        ];
  const sources = [...documents, ...web, ...finishSource];
  return sources.length > 0 ? sources : refuse(ctx.files.collected, "collection.documents", "the collection names no source document and no web page");
}

function brandRecord(ctx: Context): SiteBrand {
  return brandRecordOf(ctx.brand, ctx.input.brandFolder, ctx.collected.retrieved);
}

/** The sidecar's words, checked: two sentences of introduction at most, no prestige, no measure the source does not print. */
function checkSidecarWords(ctx: Context): void {
  const printed = printedText(ctx);
  checkCopy(ctx, "copy.summary", ctx.site.copy.summary, printed);
  checkIntro(ctx, "copy.intro", ctx.site.copy.intro, printed);
  ctx.site.facts.forEach((fact, index) => checkCopy(ctx, `facts[${index}]`, fact, printed));
  ctx.site.keyFacts.forEach((fact, index) =>
    typeof fact.value === "string" ? checkWords(ctx, `keyFacts[${index}].value`, fact.value, printed) : checkCopy(ctx, `keyFacts[${index}].value`, fact.value, printed),
  );
}

/** The sentence that marks translated copy for the owner's review, naming where the English comes from. */
function copyNote(ctx: Context): readonly string[] {
  const { copy } = ctx.site;
  return copy.greek === "translated" ? [`The source prints no Greek: the Greek copy of this record translates its English text (${copy.source}) and awaits the owner's review.`] : [];
}

function downloads(ctx: Context): SiteCollection["downloads"] {
  return ctx.site.downloads.map((entry, index) => {
    const document = ctx.collected.collection.documents.find((candidate) => candidate.file === entry.document);
    if (document === undefined) refuse(ctx.files.site, `downloads[${index}].document`, `"${entry.document}" is not a document of collected.json`);
    return requestDownload(ctx, document, entry.label, `collection.documents`);
  });
}

/** The collected products the sidecar selects, when it selects (one collected file, several collections); all of them otherwise. */
function selected(input: DigestInput, collected: DigestInput["collected"]): DigestInput["collected"] {
  const choice = input.site.select;
  if (choice === undefined) return collected;
  const products = collected.products.filter((product) => (product as Readonly<Record<string, unknown>>)[choice.by] === choice.value);
  if (products.length === 0) refuse(`${input.folder}/data/${input.sidecar ?? "site.json"}`, "select", `no product of collected.json prints ${choice.by} "${choice.value}"`);
  return { ...collected, products };
}

/**
 * The collected file without the lists the sidecar names as the maker's whole range (`brandWide`) or withholds while their
 * sources disagree (`withheldLists`): no entry of them reaches the record.
 */
function withoutBrandWide(input: DigestInput, collected: DigestInput["collected"]): DigestInput["collected"] {
  const file = `${input.folder}/data/${input.sidecar ?? "site.json"}`;
  const emptied: Record<string, never[]> = {};
  for (const [field, given] of [["brandWide", input.site.brandWide], ["withheldLists", input.site.withheldLists]] as const) {
    for (const [list, note] of Object.entries(given ?? {})) {
      if (note === undefined) continue;
      const key = list as "surfaces" | "sizes" | "finishes";
      if (collected.collection[key].length === 0) refuse(file, `${field}.${list}`, `collected.json prints no ${list}`);
      emptied[key] = [];
    }
  }
  return Object.keys(emptied).length === 0 ? collected : { ...collected, collection: { ...collected.collection, ...emptied } };
}

const LINE_CARRIED = ["name", "code", "pageUrl", "type", "specs", "images", "documents"];
const VARIANT_CARRIED = ["name", "image", "imageWidth", "imageHeight", "sourceUrl", "technicalSheet", "technicalSheetUrl", "sheet"];
const SHEET_KNOWN = ["heading", "page", "sourceUrl"];

const isPrinted = (value: unknown): boolean =>
  !(value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0) || (typeof value === "object" && !Array.isArray(value) && Object.keys(value as object).length === 0));

/** A value of a variant's sheet by a dotted path, when it is printed text. */
function sheetValue(sheet: unknown, path: string): string | null {
  const value = path.split(".").reduce<unknown>((node, key) => (node !== null && typeof node === "object" ? (node as Readonly<Record<string, unknown>>)[key] : undefined), sheet);
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

/** The collected file with each selected line's variants as its products (`variantProducts`), the line itself as none. */
function variantsAsProducts(input: DigestInput, collected: DigestInput["collected"]): DigestInput["collected"] {
  const rule = input.site.variantProducts;
  if (rule === undefined) return collected;
  const file = `${input.folder}/data/${input.sidecar ?? "site.json"}`;
  const lines = collected.products as unknown as readonly Readonly<Record<string, unknown>>[];
  const variants = lines.flatMap((line) => (Array.isArray(line[rule.from]) ? (line[rule.from] as readonly Readonly<Record<string, unknown>>[]) : []).map((variant) => ({ line, variant })));
  if (variants.length === 0) refuse(file, "variantProducts.from", `no selected product prints "${rule.from}"`);
  const lineExtra = lines.flatMap((line) => Object.keys(line).filter((key) => key !== rule.from && !LINE_CARRIED.includes(key) && isPrinted(line[key])));
  const strayLine = lineExtra.find((key) => rule.lineFields[key] === undefined);
  if (strayLine !== undefined) refuse(file, "variantProducts.lineFields", `the line prints ${strayLine}, which no product carries; give the reason`);
  const sheetPaths = new Set(Object.keys(rule.sheetSpecs).map((path) => path.split(".")[0]));
  const variantExtra = variants.flatMap(({ variant }) => [
    ...Object.keys(variant).filter((key) => !VARIANT_CARRIED.includes(key) && isPrinted(variant[key])),
    ...(variant.sheet !== null && typeof variant.sheet === "object" ? Object.keys(variant.sheet).filter((key) => !SHEET_KNOWN.includes(key) && !sheetPaths.has(key) && isPrinted((variant.sheet as Readonly<Record<string, unknown>>)[key])).map((key) => `sheet.${key}`) : []),
  ]);
  const strayVariant = variantExtra.find((key) => rule.variantFields[key] === undefined);
  if (strayVariant !== undefined) refuse(file, "variantProducts.variantFields", `a variant prints ${strayVariant}, which no product carries; give the reason`);
  for (const path of Object.keys(rule.sheetSpecs)) {
    if (!variants.some(({ variant }) => sheetValue(variant.sheet, path) !== null)) refuse(file, `variantProducts.sheetSpecs["${path}"]`, "no variant's sheet prints it");
  }
  const text = (value: unknown): string | null => (typeof value === "string" && value.trim() !== "" ? value : null);
  const products = variants.map(({ line, variant }) => {
    const sheet = variant.sheet as Readonly<Record<string, unknown>> | undefined;
    const sheetSource = text(sheet?.sourceUrl);
    const image = text(variant.image);
    const document = text(variant.technicalSheet);
    return {
      name: String(variant.name),
      code: null,
      pageUrl: text(variant.sourceUrl) ?? text(line.pageUrl),
      type: String(line.type),
      description: null,
      specs: [
        ...((line.specs as readonly unknown[] | undefined) ?? []),
        ...Object.entries(rule.sheetSpecs).flatMap(([path, label]) => {
          const value = sheetValue(sheet, path);
          return value === null ? [] : [{ label, value, sourceUrl: sheetSource }];
        }),
      ],
      finishes: [],
      images: image === null ? [] : [{ file: image, url: null, kind: "product", caption: null, width: variant.imageWidth ?? null, height: variant.imageHeight ?? null, sourceUrl: text(variant.sourceUrl) }],
      documents: document === null ? [] : [{ file: document, url: text(variant.technicalSheetUrl), title: "Technical sheet", kind: "technical-sheet" }],
    };
  });
  // The line is the record: its own pictures (not its variants') and files become the collection's, for its slots and downloads.
  const variantFiles = new Set(variants.map(({ variant }) => text(variant.image)).filter((file): file is string => file !== null));
  const lineImages = collected.products.flatMap((product) => product.images).filter((image) => !variantFiles.has(image.file));
  const lineDocuments = collected.products.flatMap((product) => product.documents);
  const known = (list: readonly { readonly file?: string | null }[], file: string | null | undefined) => list.some((entry) => entry.file === file);
  return {
    ...collected,
    collection: {
      ...collected.collection,
      images: [...collected.collection.images, ...lineImages.filter((image) => !known(collected.collection.images, image.file))],
      documents: [...collected.collection.documents, ...lineDocuments.filter((document) => document.file == null || !known(collected.collection.documents, document.file))],
    },
    products: products as unknown as DigestInput["collected"]["products"],
    // The lines as printed, so that what the record's copy and facts quote of them is still found among the printed words.
    variantLines: lines,
  } as DigestInput["collected"];
}

/** The collected file without the size rows the sidecar withholds by name (`withheldFormats`); a name no row prints stops the digest. */
function withoutWithheldFormats(input: DigestInput, collected: DigestInput["collected"]): DigestInput["collected"] {
  const withheld = input.site.withheldFormats;
  if (withheld.length === 0) return collected;
  const file = `${input.folder}/data/${input.sidecar ?? "site.json"}`;
  withheld.forEach((entry, at) => {
    if (!collected.collection.sizes.some((row) => row.name === entry.name)) refuse(file, `withheldFormats[${at}].name`, `no size row of collected.json is named "${entry.name}"`);
  });
  const names = new Set(withheld.map((entry) => entry.name));
  return { ...collected, collection: { ...collected.collection, sizes: collected.collection.sizes.filter((row) => typeof row.name !== "string" || !names.has(row.name)) } };
}

/** The format legend: each mark printed in a size or thickness the record shows, its meaning in words collected.json prints. */
function formatLegendOf(ctx: Context): SiteCollection["formatLegend"] {
  const printed = ctx.collected.collection.sizes.flatMap((row) => [row.size, row.thickness ?? ""]);
  const source = JSON.stringify(ctx.collected).replace(/\s+/g, " ");
  return ctx.site.formatLegend.map((entry, at) => {
    if (!printed.some((value) => value.includes(entry.badge))) refuse(ctx.files.site, `formatLegend[${at}].badge`, `"${entry.badge}" is printed in no size or thickness`);
    if (!source.includes(entry.meaning.en.replace(/\s+/g, " "))) refuse(ctx.files.site, `formatLegend[${at}].meaning.en`, `"${entry.meaning.en}" is not printed in collected.json`);
    return { badge: entry.badge, meaning: typeset(entry.meaning) };
  });
}

type SidecarKeyFact = Context["site"]["keyFacts"][number];

/**
 * A key fact the sidecar states: copy in both languages, or a value written as printed, one string; marked `words: true`,
 * the printed value takes the site's word list's Greek on the Greek page (as 4Design's size lines).
 */
function sidecarKeyFact(ctx: Context, fact: SidecarKeyFact, at: number): { readonly value: SiteCollection["keyFacts"][number]; readonly words: readonly string[] } {
  if (fact.words === true) {
    if (typeof fact.value !== "string") refuse(ctx.files.site, `keyFacts[${at}].words`, "only a value written as printed, one string, takes the word list's Greek");
    const glossed = greekWords(fact.value);
    return { value: { label: fact.label, value: textValue(typeset({ el: glossed.el, en: fact.value })) }, words: glossed.words };
  }
  return { value: { label: fact.label, value: typeof fact.value === "string" ? typeset({ el: fact.value, en: fact.value }).el : typeset(fact.value) }, words: [] };
}

export function digestCollection(input: DigestInput): Digest {
  const chosen = selected(input, relativePaths(input.collected, input.folder, `${input.folder}/data/collected.json`));
  // The products the sidecar leaves out are dropped whole before the record is made (left-out-products.ts).
  const left = leftOutProducts(input, chosen);
  const ctx = contextOf({ ...input, collected: variantsAsProducts(input, withoutWithheldFormats(input, withoutBrandWide(input, withoutLeftOut(chosen, left)))) });
  checkPlace(ctx);
  const name = recordName(ctx);
  checkSizeWords(ctx);
  checkOptionNames(ctx);
  const range = mapRange(ctx);
  const charts = mapCharts(ctx, range.colours);
  const decors = decorFacts(ctx);
  const applications = mapApplications(ctx);
  const technical = mapTechnical(ctx);
  const configurations = mapConfigurations(ctx);
  const codes = mapCodes(ctx);
  checkLeftOut(ctx);
  checkSidecarWords(ctx);
  const media = mapMedia(ctx);
  const sources = collectionSources(ctx);
  const products = mapProducts(ctx, sources);
  const decorProducts = mapDecorProducts(ctx, sources);
  const allProducts = [...products.products, ...decorProducts.products];
  const slugs = allProducts.map((product) => product.slug);
  const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
  if (twice !== undefined) refuse(ctx.files.collected, "products", `two products would both be ${twice}: a product and a decor share a name`);
  const { site, collected } = ctx;
  checkWithheld(ctx);
  const keyFacts = site.keyFacts.map((fact, at) => sidecarKeyFact(ctx, fact, at));
  const wide = [site.brandWide?.surfaces, site.brandWide?.sizes, site.withheldLists?.finishes, site.withheldLists?.surfaces, site.withheldLists?.sizes].filter((note): note is string => note !== undefined);
  const unknown = [
    ...site.unknown,
    ...wide,
    ...ctx.site.withheld.map((entry) => entry.note),
    ...ctx.site.withheldFormats.map((entry) => entry.note),
    ...left.map((entry) => entry.note),
    ...(site.thickness === undefined ? [] : [site.thickness.note]),
    ...(site.configurations?.fixes ?? []).map((fix) => fix.note),
    ...sizeWordsNote(ctx),
    ...optionNamesNote(ctx),
    ...(charts.charts === undefined ? [] : [CHART_CAPTIONS_NOTE]),
    ...copyNote(ctx),
    ...technicalNote(technical?.words ?? []),
    ...wordsNote("the configurations table gives", configurations?.words ?? []),
    ...wordsNote("the key facts give", [...new Set(keyFacts.flatMap((fact) => fact.words))]),
  ];
  const designer = collected.collection.designer ?? null;
  const collection: SiteCollection = {
    id: site.slug,
    slug: site.slug,
    status: ctx.brand.status,
    sources: [...sources],
    ...(unknown.length === 0 ? {} : { unknown }),
    ...(site.flags.length === 0 ? {} : { flags: [...site.flags] }),
    name,
    brand: ctx.brand.slug,
    category: site.category,
    sub: site.sub,
    summary: typeset(site.copy.summary),
    intro: typeset(site.copy.intro),
    facts: [...site.facts.map(typeset), ...decors],
    keyFacts: [
      ...(designer === null ? [] : [{ label: { ...DESIGNER }, value: designer }]),
      ...sizeFact(ctx),
      ...keyFacts.map((fact) => fact.value),
    ],
    colours: [...charts.colours],
    surfaces: [...range.surfaces],
    formats: Object.fromEntries(Object.entries(range.formats).map(([key, rows]) => [key, [...rows]])),
    formatLegend: [...formatLegendOf(ctx)],
    material: range.material,
    applications,
    thickness: [...range.thickness],
    formatGroups: [...site.formatGroups],
    media: media.media,
    ...(technical === undefined ? {} : { technical: technical.table }),
    ...(configurations === undefined ? {} : { configurations: configurations.table }),
    ...(codes === undefined ? {} : { codes }),
    ...(charts.charts === undefined ? {} : { charts: [...charts.charts] }),
    downloads: downloads(ctx),
    enquiry: { types: [...site.enquiry] },
  };
  const digest: Digest = { collection, brand: brandRecord(ctx), products: allProducts, pictures: uniqueJobs(ctx, [...media.jobs, ...range.jobs, ...charts.jobs, ...products.jobs, ...decorProducts.jobs]) };
  checkUnnamed(ctx.files.site, left, digest);
  return digest;
}
