// The record pages' views: brand, collection, product, showroom, and the Moodboard stories. Each routed view carries its
// own href, its alternates and its metadata; references become cards or RefViews. Every text is drawn with its figures
// joined to their units (common.ts); codes stay as printed.
import type { EnquiryType, RoutedType } from "../constants.ts";
import { joinUnits } from "../../format.ts";
import { ENQUIRY_ANCHOR, alternatesFor, contactPath, pagePath, pathFor } from "../routes.ts";
import type { Brand, Collection, Localized, MoodboardStory, Product, Showroom } from "../schemas/index.ts";
import type { BrandView, ChartView, CodeListView, CollectionView, ConfigurationTableView, EnquiryView, PageCommon, ProductView, ShowroomView, StoryView } from "../views.ts";
import { brandCard, collectionCard, collectionProductCard, collectionsOf, listOf, productCard, productsIn, productsOf } from "./cards.ts";
import {
  downloadView,
  editorialView,
  formatRowView,
  imagePair,
  imageView,
  legendView,
  localized,
  materialView,
  optionView,
  optionalImage,
  optionalLocalized,
  scopeView,
  specRows,
  surfaceView,
  techTableView,
  text,
  texts,
  thicknessList,
} from "./common.ts";
import { pageLabel, record, refView } from "./context.ts";
import type { Context } from "./context.ts";
import { ownFinishes, separateArticles } from "./finishes.ts";

interface SeoFields {
  readonly seo?: { readonly title?: Localized; readonly description?: Localized };
}

/** href, alternates and metadata of a record page; the record's own seo fields win over the fallbacks. */
function pageCommon(ctx: Context, type: RoutedType, slug: string, fields: SeoFields, title: string, description: string): PageCommon {
  return {
    href: pathFor(type, slug, ctx.locale),
    alternates: alternatesFor(pathFor(type, slug, "el")),
    seo: {
      title: optionalLocalized(ctx, fields.seo?.title) ?? title,
      description: optionalLocalized(ctx, fields.seo?.description) ?? description,
    },
  };
}

/** A record page's own form, at #enquiry, offering these request types. */
function enquiry(types: readonly EnquiryType[]): EnquiryView {
  return { types: [...types], href: ENQUIRY_ANCHOR };
}

export function brandView(ctx: Context, brand: Brand): BrandView {
  const card = brandCard(ctx, brand);
  return {
    ...pageCommon(ctx, "brand", brand.slug, brand, card.name, card.summary),
    id: brand.id,
    slug: brand.slug,
    name: card.name,
    legal: brand.legal === undefined ? undefined : joinUnits(brand.legal),
    website: brand.website,
    summary: card.summary,
    body: texts(ctx, brand.body),
    editorial: brand.editorial ? editorialView(ctx, brand.editorial) : undefined,
    media: { card: optionalImage(ctx, brand.media?.card), hero: optionalImage(ctx, brand.media?.hero) },
    back: { label: pageLabel(ctx, "brands"), href: pagePath("brands", ctx.locale), external: false },
    collections: listOf(collectionsOf(ctx, (item) => item.brand === brand.id).map((item) => collectionCard(ctx, item))),
    products: listOf(productsOf(ctx, (item) => item.brand === brand.id).map((item) => productCard(ctx, item))),
    enquiry: enquiry(["info"]),
  };
}

function configurationsView(ctx: Context, table: NonNullable<Collection["configurations"]>): ConfigurationTableView {
  return {
    source: localized(ctx, table.source),
    complete: table.complete,
    note: optionalLocalized(ctx, table.note) ?? null,
    columns: table.columns.map((column) => ({ key: column.key, label: localized(ctx, column.label) })),
    // A cell in both languages reads in the page's language; one printed string reads the same in both.
    rows: table.rows.map((row) => ({ cells: Object.fromEntries(Object.entries(row.cells).map(([key, cell]) => [key, cell === null ? null : text(ctx, cell)])) })),
  };
}

function codesView(ctx: Context, list: NonNullable<Collection["codes"]>): CodeListView {
  return {
    source: localized(ctx, list.source),
    note: optionalLocalized(ctx, list.note) ?? null,
    codes: list.codes.map((entry) => {
      const images = entry.photos.map((photo) => imageView(ctx, photo));
      return {
        code: entry.code,
        images: images.filter((image): image is NonNullable<typeof image> => image !== null),
        pending: images.filter((image) => image === null).length,
        captions: entry.photos.flatMap((photo) => (photo.caption === undefined ? [] : [localized(ctx, photo.caption)])),
      };
    }),
    builds: list.builds.map((build) => ({ name: localized(ctx, build.name), facts: texts(ctx, build.facts) })),
  };
}

/** The colour charts, each with the names of the options it prints, in the record's order. */
function chartsView(ctx: Context, collection: Collection): readonly ChartView[] {
  return (collection.charts ?? []).flatMap((chart) => {
    const image = imageView(ctx, chart.image);
    if (image === null) return [];
    const codes = collection.colours.filter((colour) => colour.chart === chart.id).map((colour) => text(ctx, colour.name));
    return [{ id: chart.id, image, codes }];
  });
}

export function collectionView(ctx: Context, collection: Collection): CollectionView {
  const card = collectionCard(ctx, collection);
  const formats = Object.fromEntries(Object.entries(collection.formats).map(([key, rows]) => [key, rows.map((row) => formatRowView(ctx, row))]));
  return {
    ...pageCommon(ctx, "collection", collection.slug, collection, card.name, card.summary),
    id: collection.id,
    slug: collection.slug,
    name: card.name,
    brand: card.brand,
    back: { label: card.brand.name, href: card.brand.href, external: false },
    category: collection.category ?? null,
    sub: collection.sub ?? null,
    summary: card.summary,
    intro: localized(ctx, collection.intro),
    facts: card.facts,
    keyFacts: specRows(ctx, collection.keyFacts),
    colours: card.colours,
    surfaces: collection.surfaces.map((surface) => surfaceView(ctx, surface)),
    formats,
    formatLegend: legendView(ctx, collection.formatLegend),
    material: materialView(ctx, collection.material),
    applications: card.applications,
    thickness: thicknessList(ctx, collection.thickness),
    formatGroups: [...collection.formatGroups],
    media: {
      card: card.image,
      hero: collection.media.hero === undefined ? null : imageView(ctx, collection.media.hero),
      portraits: imagePair(ctx, collection.media.portraits),
      wide: optionalImage(ctx, collection.media.wide),
    },
    editorial: collection.editorial ? editorialView(ctx, collection.editorial) : undefined,
    technical: techTableView(ctx, collection.technical),
    ...(collection.configurations === undefined ? {} : { configurations: configurationsView(ctx, collection.configurations) }),
    ...(collection.codes === undefined ? {} : { codes: codesView(ctx, collection.codes) }),
    ...(collection.charts === undefined ? {} : { charts: chartsView(ctx, collection) }),
    downloads: collection.downloads.map((download) => downloadView(ctx, download)),
    enquiry: enquiry(collection.enquiry.types),
    products: listOf(productsIn(ctx, collection.id).map((item) => collectionProductCard(ctx, item))),
  };
}

export function productView(ctx: Context, product: Product): ProductView {
  const card = productCard(ctx, product);
  const parent = card.collection ?? card.brand;
  // The articles sold separately that the product takes are not among its finishes (finishes.ts).
  const articles = separateArticles(product);
  return {
    ...pageCommon(ctx, "product", product.slug, product, card.name, product.summary === null ? card.type : card.summary),
    id: product.id,
    slug: product.slug,
    name: card.name,
    brand: card.brand,
    collection: card.collection,
    back: { label: parent.name, href: parent.href, external: false },
    category: product.category ?? null,
    type: card.type,
    summary: card.summary,
    features: texts(ctx, product.features),
    formats: product.formats.map((row) => formatRowView(ctx, row)),
    formatLegend: legendView(ctx, product.formatLegend),
    finishes: ownFinishes(product).map((finish) => optionView(ctx, finish)),
    ...(articles.length === 0 ? {} : { separateOptions: articles.map((article) => optionView(ctx, article)) }),
    ...(product.finishParts === undefined ? {} : { finishParts: texts(ctx, product.finishParts) }),
    keyFacts: specRows(ctx, product.keyFacts),
    technical: techTableView(ctx, product.technical),
    scope: scopeView(ctx, product.scope),
    downloads: product.downloads.map((download) => downloadView(ctx, download)),
    enquiry: enquiry(product.enquiry.types),
    gallery: product.gallery.map((image) => imageView(ctx, image)),
    media: { card: card.image, pair: imagePair(ctx, product.media.pair), wide: optionalImage(ctx, product.media.wide) },
    detail: product.detail
      ? { statement: localized(ctx, product.detail.statement), body: localized(ctx, product.detail.body), image: imageView(ctx, product.detail.image) }
      : undefined,
    statement: optionalLocalized(ctx, product.statement),
    imageMode: product.imageMode,
    related: (product.related ?? []).map((ref) => productCard(ctx, record(ctx, "product", ref.id))),
  };
}

export function showroomView(ctx: Context, showroom: Showroom): ShowroomView {
  const name = localized(ctx, showroom.name);
  const intro = optionalLocalized(ctx, showroom.intro);
  return {
    ...pageCommon(ctx, "showroom", showroom.slug, showroom, name, intro ?? localized(ctx, ctx.catalog.site.seo.description)),
    id: showroom.id,
    slug: showroom.slug,
    name,
    address: showroom.address[ctx.locale].map((line) => joinUnits(line)),
    phones: [...showroom.phones],
    email: showroom.email,
    hours: showroom.hours.map((row) => ({ days: localized(ctx, row.days), daysShort: optionalLocalized(ctx, row.daysShort), time: localized(ctx, row.time) })),
    maps: showroom.maps,
    intro,
    description: texts(ctx, showroom.description),
    media: {
      card: optionalImage(ctx, showroom.media.card),
      hero: optionalImage(ctx, showroom.media.hero),
      portraits: imagePair(ctx, showroom.media.portraits),
      wide: optionalImage(ctx, showroom.media.wide),
    },
    back: { label: pageLabel(ctx, "showrooms"), href: pagePath("showrooms", ctx.locale), external: false },
    enquiry: enquiry(["showroom"]),
    bookHref: contactPath(ctx.locale, { type: "showroom", showroom: showroom.id }),
  };
}

export function storyView(ctx: Context, story: MoodboardStory): StoryView {
  return {
    id: story.id,
    anchor: story.id,
    eyebrow: optionalLocalized(ctx, story.eyebrow),
    title: localized(ctx, story.title),
    body: localized(ctx, story.body),
    image: imageView(ctx, story.image),
    wide: optionalImage(ctx, story.wide),
    related: story.related.map((ref) => refView(ctx, ref.type, ref.id)),
    credits: (story.credits ?? []).map((credit) => ({ role: localized(ctx, credit.role), name: joinUnits(credit.name) })),
  };
}
