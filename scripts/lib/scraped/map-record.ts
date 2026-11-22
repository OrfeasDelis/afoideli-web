// Maps a scraped record (scraping/schemas/FIELDS.md) onto the site's own record shape (lib/content/schemas/records.ts),
// the shape content/products/zucchetti-*.json already has. Pure: no file is read or written here.
//   - Nothing is added. A value is the supplier's as printed; a null spec is left out of the key facts and its sentence
//     stays in `unknown`; a printed English word the supplier's wording has no Greek for stops the import.
//   - Every record is written in review. `flags` are carried over, so a flagged record cannot be published.
//   - Downloads are requests with no file: a supplier's PDF is review material until its rights are cleared.
import type { z } from "zod";
import type { BrandSchema, CollectionSchema, ProductSchema } from "../../../lib/content/schemas/records.ts";
import { colourName, shownColours } from "./colours.ts";
import { productImageRoles } from "./media-plan.ts";
import { collectionPicturePath, PRODUCT_MAX, productImagePath, swatchPath } from "./paths.ts";
import { decimalComma, fitInside, lowerFirst, nbsp, translate } from "./translate.ts";
import type { CompositionCopy, L, MapContext, Picture, ScrapedBrand, ScrapedCollection, ScrapedDownload, ScrapedFinish, ScrapedProduct, ScrapedSource } from "./types.ts";

export type SiteBrand = z.infer<typeof BrandSchema>;
export type SiteCollection = z.infer<typeof CollectionSchema>;
export type SiteProduct = z.infer<typeof ProductSchema>;

type Source = SiteProduct["sources"][number];
type Download = SiteProduct["downloads"][number];
type Image = SiteProduct["gallery"][number];
type SpecRow = SiteProduct["keyFacts"][number];
type Text = SpecRow["value"];
type Option = SiteCollection["colours"][number];

const ENQUIRY_TYPES = ["info", "showroom"] as const;
const DESIGNER: L = { el: "Σχεδιαστής", en: "Designer" };
const MATERIAL: L = { el: "Υλικό", en: "Material" };
const FINISHES: L = { el: "Φινιρίσματα", en: "Finishes" };
/** The `unknown` sentence of a product whose supplier prints no description: it has no summary line (S-03). */
const NO_DESCRIPTION = "The maker prints no description of this product, so it has no summary line (S-03).";

// ---------------------------------------------------------------- shared pieces

/** A string when both languages write it alike (a name, a code), else both. */
const text = (el: string, en: string): NonNullable<Text> => (el === en ? el : { el, en });

function mapSource(source: ScrapedSource, folder: string): Source {
  return {
    label: source.label,
    file: source.file === null ? null : `${folder}/${source.file}`,
    ...(source.url === null ? {} : { url: source.url }),
    ...(source.page === null ? {} : { page: source.page }),
    retrieved: source.retrieved,
  };
}

/** The fields every record shares: status review always, `unknown` and `flags` only when they hold something. */
function meta(record: ScrapedBrand | ScrapedCollection | ScrapedProduct, folder: string, unknown: readonly string[] = record.unknown) {
  return {
    id: record.id,
    slug: record.slug,
    status: "review" as const,
    sources: record.sources.map((source) => mapSource(source, folder)),
    ...(unknown.length === 0 ? {} : { unknown: [...unknown] }),
    ...(record.flags.length === 0 ? {} : { flags: [...record.flags] }),
  };
}

function mapDownloads(downloads: readonly ScrapedDownload[], ctx: MapContext): Download[] {
  return downloads.map((download) => ({
    label: { el: translate(ctx.copy.downloadLabels, download.label, "download"), en: download.label },
    type: download.type,
    sizeBytes: null,
    languages: [...download.languages],
    source: ctx.brandLegal,
    status: "request" as const,
    file: null,
  }));
}

function mapSwatch(brand: string, finish: ScrapedFinish): string | null {
  return finish.swatchFile === null ? null : swatchPath(brand, finish);
}

function mapPicture(brand: string, collectionSlug: string, name: "card" | "hero" | "editorial", picture: Picture): Image {
  return {
    src: collectionPicturePath(brand, collectionSlug, name),
    width: picture.width,
    height: picture.height,
    alt: picture.alt,
    rights: "review",
  };
}

// ---------------------------------------------------------------- brand and collection

export function mapBrand(brand: ScrapedBrand, ctx: MapContext): SiteBrand {
  return { ...meta(brand, ctx.folder), name: brand.name, legal: brand.legal, website: brand.website, summary: ctx.copy.brandSummary };
}

function materialRow(colours: readonly ScrapedFinish[], ctx: MapContext): SpecRow[] {
  const printed = [...new Set(colours.flatMap((finish) => (finish.baseMaterial === null ? [] : [finish.baseMaterial])))];
  if (printed.length === 0) return [];
  const names = printed.map((material) => {
    const found = ctx.copy.baseMaterials[material];
    if (found === undefined) throw new Error(`Import: no wording for base material "${material}"`);
    return found;
  });
  return [{ label: MATERIAL, value: text(names.map((name) => name.el).join(" · "), names.map((name) => name.en).join(" · ")) }];
}

/** A colour listed under its door type: the catalogue's SCAV code is its note, the door type its group. */
function mapGroupedColour(brand: string, finish: ScrapedFinish, composition: CompositionCopy): Option {
  const group = composition.groups[finish.appliesTo ?? ""];
  if (group === undefined) throw new Error(`Import: the colour ${finish.id} has no door type wording for "${finish.appliesTo}"`);
  return {
    id: finish.id,
    name: colourName(finish),
    swatch: mapSwatch(brand, finish),
    status: finish.status,
    ...(finish.optionCode === null ? {} : { note: { el: finish.optionCode, en: finish.optionCode } }),
    group,
  };
}

/** The parts of a collection record that depend on how its colours are listed: the colours, the key facts and `unknown`. */
function mapColours(collection: ScrapedCollection, ctx: MapContext) {
  const composition = ctx.copy.composition;
  if (composition === undefined) {
    return {
      colours: collection.colours.map((finish) => ({ id: finish.id, name: finish.name, swatch: mapSwatch(collection.brand, finish), status: finish.status })),
      keyFacts: [
        ...(collection.designer === null ? [] : [{ label: DESIGNER, value: collection.designer }]),
        ...materialRow(collection.colours, ctx),
        { label: FINISHES, value: String(collection.colours.length) },
      ],
      unknown: collection.unknown,
    };
  }
  const shown = shownColours(collection.colours, ctx.copy);
  const hidden = collection.colours.filter((finish) => !shown.includes(finish));
  return {
    colours: shown.map((finish) => mapGroupedColour(collection.brand, finish, composition)),
    keyFacts: [
      ...(collection.designer === null ? [] : [{ label: composition.designerLabel, value: collection.designer }]),
      ...composition.facts(shown).map((row) => ({ label: row.label, value: row.value })),
    ],
    unknown: composition.unknown(collection.unknown, hidden),
  };
}

function mapEditorial(collection: ScrapedCollection, ctx: MapContext): Pick<SiteCollection, "editorial"> {
  const editorial = ctx.copy.collection.editorial;
  if (editorial === undefined) return {};
  return { editorial: { title: editorial.title, body: editorial.body, image: mapPicture(collection.brand, collection.slug, "editorial", editorial.picture) } };
}

export function mapCollection(collection: ScrapedCollection, ctx: MapContext): SiteCollection {
  const { copy } = ctx;
  const { intro } = copy.collection;
  const { colours, keyFacts, unknown } = mapColours(collection, ctx);
  return {
    ...meta(collection, ctx.folder, unknown),
    name: collection.name,
    brand: collection.brand,
    category: collection.category,
    sub: collection.sub,
    summary: copy.collection.summary,
    intro: typeof intro === "function" ? intro(collection) : intro,
    facts: [...copy.collection.facts(collection.colours, collection)],
    keyFacts,
    colours,
    surfaces: [],
    formats: {},
    formatLegend: [],
    material: {},
    applications: [],
    thickness: [],
    formatGroups: [],
    media: {
      card: mapPicture(collection.brand, collection.slug, "card", copy.collection.card),
      hero: mapPicture(collection.brand, collection.slug, "hero", copy.collection.hero),
    },
    ...mapEditorial(collection, ctx),
    downloads: mapDownloads(collection.downloads, ctx),
    enquiry: { types: [...ENQUIRY_TYPES] },
  };
}

// ---------------------------------------------------------------- product

function mapKeyFacts(product: ScrapedProduct, ctx: MapContext): SpecRow[] {
  const known = new Set(Object.keys(ctx.specLabels));
  const stray = Object.keys(product.specs).filter((key) => !known.has(key));
  if (stray.length > 0) throw new Error(`Import: ${product.slug} has specs the schema does not label: ${stray.join(", ")}`);
  const specs = Object.entries(ctx.specLabels).flatMap(([key, label]): SpecRow[] => {
    const printed = product.specs[key];
    if (printed === null || printed === undefined) return [];
    // A spec that only repeats the type (a composition's "island") is not listed twice.
    if (printed === product.type.en) return [];
    if (ctx.copy.measuredSpecs.includes(key)) return [{ label, value: nbsp(printed) }];
    const table = ctx.copy.specValues[key];
    if (table === undefined) throw new Error(`Import: no wording for the values of spec "${key}"`);
    return [{ label, value: text(nbsp(translate(table, printed, `${key} of ${product.slug}`)), nbsp(printed)) }];
  });
  return [...(product.designer === null ? [] : [{ label: DESIGNER, value: product.designer }]), ...specs];
}

/** A printed feature that a key fact already states (a spec value, or "Design <designer>") is not listed twice. */
function mapFeatures(product: ScrapedProduct, ctx: MapContext): L[] {
  const stated = new Set([
    ...Object.values(product.specs).filter((value): value is string => value !== null),
    ...(product.designer === null ? [] : [`Design ${product.designer}`]),
  ]);
  return product.features
    .filter((feature) => !stated.has(feature))
    .map((feature) => ({ el: nbsp(translate(ctx.copy.features, feature, `feature of ${product.slug}`)), en: nbsp(feature) }));
}

/** The description: the Greek the supplier prints when it differs from the English, else the English translated. */
function mapSummary(product: ScrapedProduct, ctx: MapContext): L | null {
  const printed = product.printedDescription;
  if (printed === null) return null;
  const printedEl = product.printedDescriptionEl;
  const el = printedEl != null && printedEl !== printed ? printedEl : translate(ctx.copy.descriptions, printed, `description of ${product.slug}`);
  return { el: nbsp(el), en: nbsp(printed) };
}

/** What a composition's photograph shows, by the part each finish is for. A role the vocabulary lacks is written as given. */
function mapShown(product: ScrapedProduct, composition: CompositionCopy): NonNullable<Image["shown"]> {
  return product.finishes.map((finish) => {
    const role = composition.roles[finish.appliesTo ?? ""];
    if (role === undefined) throw new Error(`Import: ${product.slug}: no wording for the part "${finish.appliesTo}"`);
    return { role: role.el, product: finish.optionCode === null ? finish.name : `${finish.name} ${finish.optionCode}`, size: null };
  });
}

function mapGallery(product: ScrapedProduct, type: L, summary: L | null, ctx: MapContext): Image[] {
  const roles = productImageRoles(ctx.copy);
  const composition = ctx.copy.composition;
  const files = [...new Set(product.images.filter((image) => roles.includes(image.role)).map((image) => image.file))];
  return files.map((file) => {
    const image = product.images.find((candidate) => candidate.file === file);
    if (image?.width == null || image.height == null) throw new Error(`Import: ${product.slug}: the photograph ${file} has no pixel size`);
    const shown = product.finishes.find((finish) => finish.imageFile === file);
    const size = fitInside(image.width, image.height, PRODUCT_MAX);
    if (composition !== undefined) {
      // A composition's scene photograph: the alternative text names the composition and what the caption lists; the caption is that list.
      if (summary === null) throw new Error(`Import: ${product.slug}: a composition prints its description, which its photograph's caption is`);
      return {
        src: productImagePath(product.brand, product.slug, file),
        ...size,
        alt: { el: `${product.name}: ${lowerFirst(summary.el)}`, en: `${product.name}: ${lowerFirst(summary.en)}` },
        caption: summary,
        shown: mapShown(product, composition),
        rights: "review" as const,
      };
    }
    const alt = {
      el: `${product.name}, ${lowerFirst(type.el)}${shown ? `, φινίρισμα ${shown.name}` : ""}`,
      en: `${product.name}, ${lowerFirst(type.en)}${shown ? `, ${shown.name} finish` : ""}`,
    };
    const code = shown?.code ?? null;
    return {
      src: productImagePath(product.brand, product.slug, file),
      ...size,
      alt,
      ...(shown && code !== null ? { caption: { el: `${code}: ${shown.name}`, en: `${code}: ${shown.name}` } } : {}),
      rights: "review" as const,
    };
  });
}

function mapTechnical(product: ScrapedProduct, ctx: MapContext): Pick<SiteProduct, "technical"> {
  const table = product.technical;
  if (table === null || table === undefined) return {};
  return {
    technical: {
      columns: table.columns.map(decimalComma),
      source: { el: translate(ctx.copy.technicalSources, table.source, `technical source of ${product.slug}`), en: table.source },
      rows: table.rows.map((row) => ({
        label: { el: translate(ctx.copy.technicalLabels, row.label, "technical row"), en: row.label },
        // The scraped format writes null where the source is silent: a row whose sheet prints no norm is stored "" (round 17, wave 6).
        norm: row.norm ?? "",
        values: row.values.map((value) => text(decimalComma(value), value)),
      })),
    },
  };
}

function mapScope(product: ScrapedProduct, ctx: MapContext): Pick<SiteProduct, "scope"> {
  // A composition's legend parts are its finishes, listed as such; they are not "included" items.
  if (product.components.length === 0 || ctx.copy.composition !== undefined) return {};
  const included = product.components.map((part) => ({ el: `${translate(ctx.copy.componentRoles, part.role, "part role")}: ${part.code}`, en: `${part.role}: ${part.code}` }));
  return { scope: { included, separate: [], shown: [] } };
}

/**
 * One finish of a product. A composition's finish takes the swatch the collection shows for the same SCAV code, the
 * part of the composition it is for as its group, and the code as its note; any other finish is as the supplier lists it.
 */
function mapProductFinish(product: ScrapedProduct, finish: ScrapedFinish, gallery: readonly Image[], ctx: MapContext): SiteProduct["finishes"][number] {
  const shownAt = finish.imageFile === null ? null : productImagePath(product.brand, product.slug, finish.imageFile);
  const position = gallery.findIndex((image) => image.src === shownAt);
  const composition = ctx.copy.composition;
  const note = composition === undefined ? finish.code : finish.optionCode;
  const shared = composition === undefined || finish.optionCode === null ? undefined : ctx.swatchByCode?.get(finish.optionCode);
  const group = composition === undefined ? undefined : composition.roles[finish.appliesTo ?? ""];
  if (composition !== undefined && group === undefined) throw new Error(`Import: ${product.slug}: no wording for the part "${finish.appliesTo}"`);
  return {
    id: finish.id,
    name: finish.name,
    swatch: shared ?? mapSwatch(product.brand, finish),
    status: finish.status,
    ...(note === null ? {} : { note: { el: note, en: note } }),
    ...(group === undefined ? {} : { group }),
    ...(position === -1 ? {} : { image: position }),
  };
}

export function mapProduct(product: ScrapedProduct, ctx: MapContext): SiteProduct {
  const type: L = { el: translate(ctx.copy.types, product.type.en, `type of ${product.slug}`), en: product.type.en };
  const summary = mapSummary(product, ctx);
  const gallery = mapGallery(product, type, summary, ctx);
  const [first] = gallery;
  if (first === undefined) throw new Error(`Import: ${product.slug} has no product photograph`);
  const features = mapFeatures(product, ctx);
  return {
    ...meta(product, ctx.folder, summary === null ? [NO_DESCRIPTION, ...product.unknown] : product.unknown),
    name: product.name,
    brand: product.brand,
    collection: product.collection,
    category: product.category,
    type,
    summary,
    ...(features.length === 0 ? {} : { features }),
    formats: [],
    formatLegend: [],
    finishes: product.finishes.map((finish) => mapProductFinish(product, finish, gallery, ctx)),
    keyFacts: mapKeyFacts(product, ctx),
    ...mapTechnical(product, ctx),
    ...mapScope(product, ctx),
    downloads: mapDownloads(product.downloads, ctx),
    enquiry: { types: [...ENQUIRY_TYPES] },
    gallery,
    media: { card: { src: first.src, width: first.width, height: first.height, alt: first.alt, rights: "review" } },
    imageMode: ctx.copy.composition === undefined ? "isolated" : "context",
  };
}
