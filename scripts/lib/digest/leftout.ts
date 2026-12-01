// Nothing printed is dropped unnoticed: a field of collected.json that the digest does not map stops it until the sidecar
// names it in `leftOut`, with the reason the record does not show it ("collection.year": "the catalogue's year, not the
// design's"). A field of a list's entries is named once for the list, with [] ("products[].versions"). An entry of
// leftOut that names nothing collected.json prints stops it too, so the list never outlives the file it describes.
import type { Context } from "./context.ts";
import { refuse } from "./schemas.ts";

const TOP = ["retrieved", "robots", "brand", "collection", "products", "notes", "variantLines"];
const COLLECTION = ["name", "category", "pageUrl", "designer", "intro", "features", "colours", "finishes", "surfaces", "sizes", "decors", "technical", "applications", "images", "documents", "cites"];
const TEXT = ["lang", "text", "sourceUrl"];
const SURFACE = ["name", "printed", "description", "swatch", "sourceUrl"];
const SIZE = ["name", "size", "thickness", "realSize", "surfaces", "colours", "codes", "sourceUrl"];
const DECOR = ["name", "size", "thickness", "realSize", "surface", "colours", "codes", "code", "image", "sourceUrl"];
const IMAGE = ["file", "url", "pageUrl", "kind", "caption", "width", "height", "sourceUrl"];
const DOCUMENT = ["file", "url", "title", "kind", "pages", "textFile", "sourceUrl", "retrieved"];
const APPLICATION = ["text", "sourceUrl"];
const PRODUCT = ["name", "code", "pageUrl", "retrieved", "type", "description", "specs", "finishes", "images", "documents", "cites"];
const SPEC = ["label", "value", "sourceUrl"];
const PRODUCT_FINISH = ["name", "code"];

/** A value that prints something: not null, not an empty string, list or object. */
function printed(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value !== "object" || Object.keys(value).length > 0;
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The paths of the printed fields of `value` that `known` does not name. */
function extra(value: unknown, known: readonly string[], at: string): readonly string[] {
  if (!isRecord(value)) return [];
  return Object.entries(value)
    .filter(([key, field]) => !known.includes(key) && printed(field))
    .map(([key]) => `${at}${key}`);
}

/** The same for every entry of a list, named once with []. */
function extraIn(list: unknown, known: readonly string[], at: string): readonly string[] {
  return Array.isArray(list) ? list.flatMap((entry) => extra(entry, known, `${at}[].`)) : [];
}

/** The row keys a technical table of the sidecar reads: each column's value key and every key its matches name. */
function technicalKeys(map: Context["site"]["technical"]): readonly string[] {
  if (map === undefined) return [];
  const matches = [...map.columns, ...map.fixes, ...map.leaveOut].flatMap((entry) => Object.keys(entry.rows ?? {}));
  return [...map.columns.map((column) => column.value), ...matches];
}

/** Every printed field of collected.json the digest does not map, each once. */
export function unmappedFields(ctx: Context): readonly string[] {
  const raw = ctx.collected as unknown as Readonly<Record<string, unknown>>;
  const collection = ctx.collected.collection as unknown as Readonly<Record<string, unknown>>;
  // The colour charts, when the sidecar maps them (charts.ts), and the options' printed headings, which their English
  // captions transcribe.
  const charts = ctx.site.charts.length > 0;
  const option = ["name", "codes", "swatch", "sourceUrl", ...(ctx.site.coloursBySurface ? [] : ["code"]), ...(charts ? ["group"] : [])];
  const decor = [...DECOR, ...(ctx.site.decorProducts === undefined ? [] : [ctx.site.decorProducts.by])];
  const products = Array.isArray(raw.products) ? raw.products : [];
  // A product's own technical table and its printed features, shown where the sidecar says so (product-extras.ts).
  const productTable = ctx.site.products?.technical;
  // And the groups its page prints its finishes in, when the sidecar shows them (finish-groups.ts).
  const productKeys = [
    ...PRODUCT,
    ...(productTable === undefined ? [] : ["technical"]),
    ...(ctx.site.products?.features === true ? ["features"] : []),
    ...(ctx.site.products?.separate === true ? ["separate"] : []),
    ...(ctx.site.products?.finishGroups === undefined ? [] : ["finishGroups"]),
  ];
  const paths = [
    ...extra(raw, TOP, ""),
    // Street's configurations and Collage's codes and builds, when the sidecar maps them (tables.ts).
    ...extra(
      collection,
      [...COLLECTION, ...(ctx.site.configurations === undefined ? [] : ["configurations"]), ...(ctx.site.codes === undefined ? [] : ["models", "versions"]), ...(charts ? ["materialCharts"] : [])],
      "collection.",
    ),
    ...extraIn(collection.intro, TEXT, "collection.intro"),
    ...extraIn(collection.features, TEXT, "collection.features"),
    ...extraIn(collection.colours, option, "collection.colours"),
    ...extraIn(collection.finishes, option, "collection.finishes"),
    ...extraIn(collection.surfaces, SURFACE, "collection.surfaces"),
    ...extraIn(collection.sizes, SIZE, "collection.sizes"),
    ...extraIn(collection.decors, decor, "collection.decors"),
    ...extraIn(collection.technical, ["label", "norm", "sourceUrl", ...technicalKeys(ctx.site.technical)], "collection.technical"),
    ...extraIn(collection.applications, APPLICATION, "collection.applications"),
    ...extraIn(collection.images, IMAGE, "collection.images"),
    ...extraIn(collection.documents, DOCUMENT, "collection.documents"),
    ...extraIn(products, productKeys, "products"),
    ...products.flatMap((product) =>
      isRecord(product)
        ? [
            ...extraIn(product.specs, SPEC, "products[].specs"),
            ...extraIn(product.finishes, PRODUCT_FINISH, "products[].finishes"),
            ...extraIn(product.images, IMAGE, "products[].images"),
            ...extraIn(product.documents, DOCUMENT, "products[].documents"),
            // A part's keys beside its text and source (a name and code it joins), named in leftOut like any printed field.
            ...(ctx.site.products?.separate === true ? extraIn(product.separate, ["text", "sourceUrl"], "products[].separate") : []),
            ...(productTable === undefined ? [] : extraIn(product.technical, ["label", "norm", "sourceUrl", ...technicalKeys(productTable)], "products[].technical")),
          ]
        : [],
    ),
  ];
  return [...new Set(paths)];
}

/** Stops on a printed field the record does not show and leftOut does not name, and on a leftOut entry that names nothing printed. */
export function checkLeftOut(ctx: Context): void {
  const unmapped = unmappedFields(ctx);
  const named = Object.keys(ctx.site.leftOut);
  const missing = unmapped.find((path) => !named.includes(path));
  if (missing !== undefined) refuse(ctx.files.site, "leftOut", `collected.json prints ${missing}, which the record does not show; give the reason in leftOut`);
  const stale = named.find((path) => !unmapped.includes(path));
  if (stale !== undefined) refuse(ctx.files.site, `leftOut["${stale}"]`, "collected.json prints nothing there that the record leaves out");
}
