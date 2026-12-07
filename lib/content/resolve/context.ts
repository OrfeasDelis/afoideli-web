// What the resolvers share: the catalogue of records served at this stage (review serves everything, production only
// published records), the language, and the lookups that resolve a reference to a name and an href.
// The integrity pass guarantees every reference resolves (and, in production, that no published record references a
// hidden one), so a reference that does not resolve here is a bug and throws.
import { joinUnits } from "../../format.ts";
import { PAGE_KEYS } from "../constants.ts";
import type { EntityType, Locale, PageKey, Stage, Status } from "../constants.ts";
import { pagePath, pathFor, storyPath } from "../routes.ts";
import type { Brand, Collection, EntityRecords, MoodboardStory, PageRecords, Product, Showroom } from "../schemas/index.ts";
import type { ContentSource, SiteRecord } from "../source.ts";
import type { RefView } from "../views.ts";

export interface Catalog {
  readonly stage: Stage;
  readonly site: SiteRecord;
  readonly pages: ReadonlyMap<PageKey, PageRecords[PageKey]>;
  readonly brand: ReadonlyMap<string, Brand>;
  readonly collection: ReadonlyMap<string, Collection>;
  readonly product: ReadonlyMap<string, Product>;
  readonly showroom: ReadonlyMap<string, Showroom>;
  readonly story: ReadonlyMap<string, MoodboardStory>;
  /** The served products of each collection, by the collection's id, in file order: one pass, not one per collection. */
  readonly productsByCollection: ReadonlyMap<string, readonly Product[]>;
}

export interface Context {
  readonly locale: Locale;
  readonly catalog: Catalog;
  /** The picture store's origin (MEDIA_BASE_URL, lib/media-base.ts), or null: the site serves public/media itself. */
  readonly media: string | null;
}

export function isServed(status: Status, stage: Stage): boolean {
  return stage === "review" || status === "published";
}

async function served<T extends EntityType>(source: ContentSource, type: T, stage: Stage): Promise<ReadonlyMap<string, EntityRecords[T]>> {
  const records = await source.all(type);
  return new Map(records.filter((record) => isServed(record.status, stage)).map((record) => [record.id, record]));
}

/** Everything the source holds that the stage serves, keyed by id; the site is always served. */
export async function loadCatalog(source: ContentSource, stage: Stage): Promise<Catalog> {
  const [site, pages, brand, collection, product, showroom, story] = await Promise.all([
    source.site(),
    Promise.all(PAGE_KEYS.map((key) => source.page(key))),
    served(source, "brand", stage),
    served(source, "collection", stage),
    served(source, "product", stage),
    served(source, "showroom", stage),
    served(source, "story", stage),
  ]);
  const visiblePages = pages.flatMap((page) => (page && isServed(page.status, stage) ? [[page.key, page] as const] : []));
  return { stage, site, pages: new Map(visiblePages), brand, collection, product, showroom, story, productsByCollection: byCollection(product) };
}

/** The products grouped by the collection they name; a product of no collection is in no group. */
function byCollection(products: ReadonlyMap<string, Product>): ReadonlyMap<string, readonly Product[]> {
  const groups = new Map<string, Product[]>();
  for (const product of products.values()) {
    if (product.collection === null) continue;
    const group = groups.get(product.collection) ?? [];
    group.push(product);
    groups.set(product.collection, group);
  }
  return groups;
}

export function record<T extends EntityType>(ctx: Context, type: T, id: string): EntityRecords[T] {
  const found = (ctx.catalog[type] as ReadonlyMap<string, EntityRecords[T]>).get(id);
  if (!found) throw new Error(`resolve: ${type} "${id}" is not served; the integrity pass should have caught this`);
  return found;
}

/**
 * The name a reference shows: names as the manufacturer writes them; showrooms and stories in the page's language; each
 * figure joined to its unit, as every text is drawn (common.ts).
 */
function nameOf(ctx: Context, type: EntityType, id: string): string {
  if (type === "showroom") return joinUnits(record(ctx, "showroom", id).name[ctx.locale]);
  if (type === "story") return joinUnits(record(ctx, "story", id).title[ctx.locale]);
  return joinUnits(record(ctx, type, id).name);
}

export function hrefOf(ctx: Context, type: EntityType, id: string): string {
  if (type === "story") return storyPath(record(ctx, "story", id).id, ctx.locale);
  return pathFor(type, record(ctx, type, id).slug, ctx.locale);
}

export function refView(ctx: Context, type: EntityType, id: string): RefView {
  return { slug: record(ctx, type, id).slug, name: nameOf(ctx, type, id), href: hrefOf(ctx, type, id) };
}

/** What a page is called where it is linked: its header or footer navigation label, else its record's title. */
export function pageLabel(ctx: Context, key: PageKey): string {
  const { header, footer } = ctx.catalog.site.navigation;
  const item = [...header, ...footer.flatMap((group) => group.items)].find(
    (nav) => "page" in nav.target && nav.target.page === key,
  );
  if (item) return joinUnits(item.label[ctx.locale]);
  const page = ctx.catalog.pages.get(key);
  return page ? joinUnits(page.title[ctx.locale]) : pagePath(key, ctx.locale);
}

interface Ordered {
  readonly id: string;
  readonly order?: number;
}

/** Recommended order: the listing order first (records without one last), then the name, then the id. */
export function recommended<T extends Ordered>(ctx: Context, nameOfRecord: (item: T) => string): (a: T, b: T) => number {
  const collator = new Intl.Collator(ctx.locale);
  return (a, b) =>
    (a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY) ||
    collator.compare(nameOfRecord(a), nameOfRecord(b)) ||
    collator.compare(a.id, b.id);
}

/** A–Z by name in the page's language's collation, then id. */
export function alphabetical<T extends Ordered>(ctx: Context, nameOfRecord: (item: T) => string): (a: T, b: T) => number {
  const collator = new Intl.Collator(ctx.locale);
  return (a, b) => collator.compare(nameOfRecord(a), nameOfRecord(b)) || collator.compare(a.id, b.id);
}
