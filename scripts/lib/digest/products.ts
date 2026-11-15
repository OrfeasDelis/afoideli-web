// A product family's products (taps, sanitary ware, radiators…): each collected product becomes its own product record of
// the collection, named and coded as printed. Its type, description, spec labels and file titles are printed English, so
// each takes its Greek from the sidecar's glossary, and the digest stops on one it has none for. A spec printed without a
// label cannot be named on the page: it is left out, and the record's `unknown` says so.
import type { z } from "zod";
import { DOWNLOAD_TYPES } from "../../../lib/content/constants.ts";
import type { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { fitInside, lowerFirst, nbsp, slugify } from "../scraped/translate.ts";
import { greek, picturePath, type Context } from "./context.ts";
import { MAX_SIDE, pictureJob, type PictureJob } from "./media.ts";
import type { CollectedDocumentEntry, CollectedProductEntry } from "./schemas.ts";
import { refuse } from "./schemas.ts";

type SiteProduct = z.output<typeof ProductSchema>;
type Download = SiteProduct["downloads"][number];
type Source = SiteProduct["sources"][number];

const NO_DESCRIPTION = { el: "[PLACEHOLDER] Περιγραφή προϊόντος", en: "[PLACEHOLDER] Product description" } as const;
const CODE = { el: "Κωδικός", en: "Code" } as const;

/** A request-only download of a printed document: its type from the file's extension, no file until rights are cleared. */
export function requestDownload(ctx: Context, document: CollectedDocumentEntry, label: Download["label"], field: string): Download {
  const extension = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(document.file ?? document.url ?? "")?.[1]?.toUpperCase() ?? "";
  const type = DOWNLOAD_TYPES.find((known) => known === extension) ?? refuse(ctx.files.collected, field, `"${document.title}" is not a file of a type the site lists (${DOWNLOAD_TYPES.join(", ")})`);
  return { label, type, sizeBytes: null, languages: [], source: ctx.brand.legal ?? ctx.brand.name, status: "request", file: null };
}

const isWeb = (address: string | null | undefined): address is string => /^https?:\/\//.test(address ?? "");

function productSlug(ctx: Context, product: CollectedProductEntry): string {
  return `${ctx.site.slug}-${slugify(product.code ?? product.name)}`;
}

function gallery(ctx: Context, product: CollectedProductEntry, slug: string, type: { el: string; en: string }, field: string) {
  return product.images.map((image, index) => {
    if (image.width == null || image.height == null) refuse(ctx.files.collected, `${field}.images[${index}]`, `${image.file} has no pixel size`);
    return {
      src: picturePath(ctx, image.file, slug),
      ...fitInside(image.width, image.height, MAX_SIDE),
      alt: { el: `${product.name}, ${lowerFirst(type.el)}`, en: `${product.name}, ${lowerFirst(type.en)}` },
      rights: "review" as const,
    };
  });
}

function mapProduct(ctx: Context, product: CollectedProductEntry, index: number, sources: readonly Source[]): { readonly record: SiteProduct; readonly jobs: readonly PictureJob[] } {
  const field = `products[${index}]`;
  const slug = productSlug(ctx, product);
  const imageMode = ctx.site.products?.imageMode ?? refuse(ctx.files.site, "products", "give products.imageMode");
  const type = { el: greek(ctx, product.type), en: product.type };
  const description = product.description ?? null;
  const unlabelled = product.specs.filter((spec) => spec.label === null).map((spec) => spec.value);
  const images = gallery(ctx, product, slug, type, `${field}`);
  const finishes = ctx.collected.collection.finishes;
  const record: SiteProduct = {
    id: slug,
    slug,
    status: ctx.brand.status,
    sources: isWeb(product.pageUrl) ? [{ label: `${ctx.collected.brand.name}, website`, file: null, url: product.pageUrl, retrieved: ctx.collected.retrieved }] : [...sources],
    ...(unlabelled.length === 0 ? {} : { unknown: [`${unlabelled.length} printed ${unlabelled.length === 1 ? "value has" : "values have"} no label and ${unlabelled.length === 1 ? "is" : "are"} not shown: ${unlabelled.join(", ")}`] }),
    name: product.name,
    brand: ctx.brand.slug,
    collection: ctx.site.slug,
    category: ctx.site.category,
    type,
    summary: description === null ? { ...NO_DESCRIPTION } : { el: nbsp(greek(ctx, description)), en: nbsp(description) },
    formats: [],
    formatLegend: [],
    finishes: product.finishes.map((finish) => {
      const swatch = finishes.find((entry) => entry.name === finish.name)?.swatch ?? null;
      return {
        id: slugify(finish.name),
        name: finish.name,
        swatch: swatch === null ? null : picturePath(ctx, swatch),
        status: "documented" as const,
        ...(finish.code == null ? {} : { note: { el: finish.code, en: finish.code } }),
      };
    }),
    keyFacts: [
      ...(product.code == null ? [] : [{ label: { ...CODE }, value: product.code }]),
      ...product.specs.flatMap((spec) => (spec.label === null ? [] : [{ label: { el: greek(ctx, spec.label), en: spec.label }, value: nbsp(spec.value) }])),
    ],
    downloads: product.documents.map((document, at) => requestDownload(ctx, document, { el: greek(ctx, document.title), en: document.title }, `${field}.documents[${at}]`)),
    enquiry: { types: [...ctx.site.enquiry] },
    gallery: images,
    media: { card: images[0] ?? { src: null, width: null, height: null, alt: { el: `${product.name}, ${lowerFirst(type.el)}`, en: `${product.name}, ${lowerFirst(type.en)}` }, rights: "review" } },
    imageMode,
  };
  return { record, jobs: product.images.map((image) => pictureJob(ctx, image.file, slug, image)) };
}

export interface ProductParts {
  readonly products: readonly SiteProduct[];
  readonly jobs: readonly PictureJob[];
}

export function mapProducts(ctx: Context, sources: readonly Source[]): ProductParts {
  const { products } = ctx.collected;
  if (products.length === 0) return { products: [], jobs: [] };
  if (ctx.site.products === undefined) refuse(ctx.files.site, "products", `collected.json holds ${products.length} products; give products.imageMode`);
  const mapped = products.map((product, index) => mapProduct(ctx, product, index, sources));
  const slugs = mapped.map(({ record }) => record.slug);
  const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
  if (twice !== undefined) refuse(ctx.files.collected, "products", `two products would both be ${twice}: their codes or names are the same`);
  return { products: mapped.map(({ record }) => record), jobs: mapped.flatMap(({ jobs }) => jobs) };
}
