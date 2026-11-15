// The digest step, pure (scraping/README.md, "From collected.json to a site record"): a collection folder's collected.json,
// its sidecar data/site.json and its brand's brand.json become the site's collection record, the brand record, a product
// record per collected product, and the pictures to write. No supplier is named here: everything a supplier differs by is
// in its sidecars. Nothing is added to what the source prints; anything the digest cannot carry whole stops it, naming
// the file and the field, so a person fixes the sidecar or the collector's file instead of a page showing less or more.
import type { z } from "zod";
import type { BrandSchema, CollectionSchema, ProductSchema } from "../../../lib/content/schemas/records.ts";
import { contextOf, documentPath, listed, pageReference, type Context, type DigestInput } from "./context.ts";
import { mapMedia, uniqueJobs, type PictureJob } from "./media.ts";
import { mapProducts, requestDownload } from "./products.ts";
import { decorFacts, mapApplications, mapRange, sizeFact } from "./range.ts";
import { refuse } from "./schemas.ts";
import { checkCopy, checkIntro, checkWords, printedText, typeset } from "./text.ts";

export type { DigestInput, TaxonomyCategory } from "./context.ts";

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

const ABSOLUTE = /^(?:[A-Za-z]:[\\/]|[\\/])/;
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

/** What collected.json may hold that the digest does not carry yet: it stops rather than leave a printed value out. */
function checkUnmapped(ctx: Context): void {
  const { collection, products } = ctx.collected;
  if (collection.technical.length > 0) {
    refuse(ctx.files.collected, "collection.technical", `${collection.technical.length} ${collection.technical.length === 1 ? "row" : "rows"} printed; technical tables are not mapped yet`);
  }
  const files = [
    ...collection.images.map((image, index) => ({ file: image.file, field: `collection.images[${index}].file` })),
    ...products.flatMap((product, at) => product.images.map((image, index) => ({ file: image.file, field: `products[${at}].images[${index}].file` }))),
    ...[...collection.colours, ...collection.finishes, ...collection.surfaces].flatMap((option) => (option.swatch == null ? [] : [{ file: option.swatch, field: "collection swatch" }])),
  ];
  const absolute = files.find((entry) => ABSOLUTE.test(entry.file));
  if (absolute !== undefined) refuse(ctx.files.collected, absolute.field, `"${absolute.file}" must be relative to the collection folder`);
}

/** Every "<file>#page=<n>" reference the collection's facts make, by document file name. */
function pagesRead(ctx: Context): ReadonlyMap<string, readonly number[]> {
  const { collection } = ctx.collected;
  const references = [
    ...collection.intro,
    ...collection.features,
    ...collection.colours,
    ...collection.finishes,
    ...collection.surfaces,
    ...collection.sizes,
    ...collection.decors,
    ...collection.applications,
    ...collection.images,
  ].flatMap((entry) => {
    const found = pageReference(entry.sourceUrl);
    return found === null ? [] : [found];
  });
  return references.reduce((pages, { file, page }) => {
    const known = pages.get(file) ?? [];
    return new Map([...pages, [file, known.includes(page) ? known : [...known, page].sort((a, b) => a - b)]]);
  }, new Map<string, readonly number[]>());
}

const isWeb = (address: string | null | undefined): address is string => /^https?:\/\//.test(address ?? "");
const extensionOf = (address: string): string => /\.([a-z0-9]+)$/i.exec(address)?.[1]?.toUpperCase() ?? "";

/** The collection's sources: each collected document with the pages read, and the collection's web page. */
function collectionSources(ctx: Context): readonly Source[] {
  const { collected } = ctx;
  const pages = pagesRead(ctx);
  const documents = collected.collection.documents.map((document): Source => {
    const address = document.file ?? document.url ?? "";
    const extension = extensionOf(address.split(/[?#]/)[0] ?? "");
    const read = pages.get(address.split("/").pop() ?? address) ?? [];
    const where = read.length === 0 ? null : `${extension === "PDF" ? "PDF " : ""}${read.length === 1 ? "page" : "pages"} ${read.join(", ")}`;
    return {
      label: `${collected.brand.name}, ${document.title}${document.kind ? `, ${document.kind}` : ""}${extension === "" ? "" : ` (${extension})`}`,
      file: document.file == null ? null : documentPath(ctx, document.file),
      ...(isWeb(document.url) ? { url: document.url } : {}),
      ...(where === null ? {} : { page: where }),
      retrieved: collected.retrieved,
    };
  });
  const page = collected.collection.pageUrl;
  const web: readonly Source[] = isWeb(page) ? [{ label: `${collected.brand.name}, website`, file: null, url: page, retrieved: collected.retrieved }] : [];
  const sources = [...documents, ...web];
  return sources.length > 0 ? sources : refuse(ctx.files.collected, "collection.documents", "the collection names no source document and no web page");
}

function brandRecord(ctx: Context): SiteBrand {
  const { brand } = ctx;
  return {
    id: brand.slug,
    slug: brand.slug,
    status: brand.status,
    sources: brand.sources.map((source, index) => {
      const mapped = source.document === undefined ? null : brand.documents[source.document];
      if (mapped === undefined) refuse(ctx.files.brand, `sources[${index}].document`, `"${source.document}" is not one of the brand's documents (${listed(Object.keys(brand.documents))})`);
      return {
        label: source.label,
        file: mapped === null ? null : `${ctx.input.brandFolder}/${mapped}`,
        ...(source.url === undefined ? {} : { url: source.url }),
        ...(source.page === undefined ? {} : { page: source.page }),
        retrieved: ctx.collected.retrieved,
      };
    }),
    ...(brand.unknown.length === 0 ? {} : { unknown: [...brand.unknown] }),
    name: brand.name,
    ...(brand.legal === undefined ? {} : { legal: brand.legal }),
    ...(brand.website === undefined ? {} : { website: brand.website }),
    summary: brand.summary,
  };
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

export function digestCollection(input: DigestInput): Digest {
  const ctx = contextOf(input);
  checkPlace(ctx);
  checkUnmapped(ctx);
  const range = mapRange(ctx);
  const decors = decorFacts(ctx);
  const applications = mapApplications(ctx);
  checkSidecarWords(ctx);
  const media = mapMedia(ctx);
  const sources = collectionSources(ctx);
  const products = mapProducts(ctx, sources);
  const { site, collected } = ctx;
  const unknown = [...site.unknown, ...copyNote(ctx)];
  const designer = collected.collection.designer ?? null;
  const collection: SiteCollection = {
    id: site.slug,
    slug: site.slug,
    status: ctx.brand.status,
    sources: [...sources],
    ...(unknown.length === 0 ? {} : { unknown }),
    ...(site.flags.length === 0 ? {} : { flags: [...site.flags] }),
    name: collected.collection.name,
    brand: ctx.brand.slug,
    category: site.category,
    sub: site.sub,
    summary: typeset(site.copy.summary),
    intro: typeset(site.copy.intro),
    facts: [...site.facts.map(typeset), ...decors],
    keyFacts: [
      ...(designer === null ? [] : [{ label: { ...DESIGNER }, value: designer }]),
      ...sizeFact(ctx),
      ...site.keyFacts.map((fact) => ({ label: fact.label, value: typeof fact.value === "string" ? typeset({ el: fact.value, en: fact.value }).el : typeset(fact.value) })),
    ],
    colours: [...range.colours],
    surfaces: [...range.surfaces],
    formats: Object.fromEntries(Object.entries(range.formats).map(([key, rows]) => [key, [...rows]])),
    formatLegend: [],
    material: range.material,
    applications,
    thickness: [...range.thickness],
    formatGroups: [...site.formatGroups],
    media: media.media,
    downloads: downloads(ctx),
    enquiry: { types: [...site.enquiry] },
  };
  return { collection, brand: brandRecord(ctx), products: products.products, pictures: uniqueJobs(ctx, [...media.jobs, ...range.jobs, ...products.jobs]) };
}
