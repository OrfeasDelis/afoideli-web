// The data layer's functions over any ContentSource: async, language first, null for a record that does not exist or
// that the stage hides. The catalogue is read from the source once and kept, and so are the lists, the collections'
// views and the search index once computed: caching stays inside the layer. lib/content/index.ts binds these functions
// to the configured source for the app. At the production stage every view leaves out the copy that begins with
// «[PLACEHOLDER]» (placeholder-copy.ts).
import { LOCALES, PAGE_KEYS, ROUTED_TYPES, isLocale } from "./constants.ts";
import { deepFreeze } from "./freeze.ts";
import { withoutPlaceholders } from "./placeholder-copy.ts";
import type { Locale, PageKey, RoutedType, Stage } from "./constants.ts";
import { brandCard, collectionCard, collectionProductCard, collectionsOf, listOf, productCard, productsOf } from "./resolve/cards.ts";
import { imageView } from "./resolve/common.ts";
import { alphabetical, isServed, loadCatalog, recommended } from "./resolve/context.ts";
import type { Catalog, Context } from "./resolve/context.ts";
import { routeList, searchIndex, slugsOf } from "./resolve/indexes.ts";
import { pageView, siteView } from "./resolve/pages.ts";
import { brandView, collectionView, productView, showroomView, storyView } from "./resolve/records.ts";
import type { PageRecords } from "./schemas/index.ts";
import type { ContentSource } from "./source.ts";
import type {
  BrandCard,
  BrandMark,
  BrandView,
  CollectionCard,
  CollectionView,
  ImageView,
  List,
  ListQuery,
  PageView,
  ProductCard,
  ProductView,
  RouteEntry,
  SearchEntry,
  ShowroomView,
  SiteView,
  StoryView,
} from "./views.ts";

export interface ContentApi {
  getSite(locale: Locale): Promise<SiteView>;
  getPage<K extends PageKey>(locale: Locale, key: K): Promise<PageView<K> | null>;
  listBrands(locale: Locale, query?: ListQuery): Promise<List<BrandCard>>;
  getBrand(locale: Locale, slug: string): Promise<BrandView | null>;
  listCollections(locale: Locale, query?: ListQuery): Promise<List<CollectionCard>>;
  getCollection(locale: Locale, slug: string): Promise<CollectionView | null>;
  listProducts(locale: Locale, query?: ListQuery): Promise<List<ProductCard>>;
  getProduct(locale: Locale, slug: string): Promise<ProductView | null>;
  getCategoryPhotograph(locale: Locale, category: string): Promise<ImageView | null>;
  listShowrooms(locale: Locale): Promise<List<ShowroomView>>;
  getShowroom(locale: Locale, slug: string): Promise<ShowroomView | null>;
  listStories(locale: Locale): Promise<List<StoryView>>;
  getSearchIndex(locale: Locale): Promise<readonly SearchEntry[]>;
  listSlugs(type: RoutedType): Promise<readonly string[]>;
  listRoutes(): Promise<readonly RouteEntry[]>;
  listBrandMarks(): Promise<readonly BrandMark[]>;
}

export interface ContentApiOptions {
  readonly stage: Stage;
  /**
   * The picture store's origin (MEDIA_BASE_URL, lib/media-base.ts): every picture address under /media/ in a view is
   * written from it. Null or left out, a view names each picture by the records' own path, served from public/media.
   */
  readonly mediaBase?: string | null;
}

function checkLocale(locale: Locale): Locale {
  if (!isLocale(locale)) throw new RangeError(`content: "${String(locale)}" is not a language of the site (${LOCALES.join(", ")})`);
  return locale;
}

function sorter<T extends { readonly id: string; readonly order?: number; readonly name: string }>(ctx: Context, query: ListQuery | undefined) {
  return query?.sort === "az" ? alphabetical<T>(ctx, (item) => item.name) : recommended<T>(ctx, (item) => item.name);
}

/** The functions' answers as the stage shows them: at the production stage without placeholder copy. */
function shownAt(stage: Stage, api: ContentApi): ContentApi {
  if (stage !== "production") return api;
  const shown =
    <A extends unknown[], R>(call: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> =>
      withoutPlaceholders(await call(...args));
  return {
    getSite: shown(api.getSite),
    getPage: shown(api.getPage) as ContentApi["getPage"],
    listBrands: shown(api.listBrands),
    getBrand: shown(api.getBrand),
    listCollections: shown(api.listCollections),
    getCollection: shown(api.getCollection),
    listProducts: shown(api.listProducts),
    getProduct: shown(api.getProduct),
    getCategoryPhotograph: shown(api.getCategoryPhotograph),
    listShowrooms: shown(api.listShowrooms),
    getShowroom: shown(api.getShowroom),
    listStories: shown(api.listStories),
    getSearchIndex: shown(api.getSearchIndex),
    listSlugs: api.listSlugs,
    listRoutes: api.listRoutes,
    listBrandMarks: api.listBrandMarks,
  };
}

/**
 * The most answers one content API keeps. The lists, collections and indexes the site asks for number a few per
 * category, brand and collection, twice over for the two languages; the bound only stops an address a visitor writes from
 * growing the memory without end. Past it an answer is still given, computed again each time.
 */
export const MAX_REMEMBERED = 4096;

/** A list query as a key: its fields in a fixed order, whatever order the caller wrote them in. */
function queryKey(query: ListQuery | undefined): string {
  return JSON.stringify([query?.brand ?? null, query?.collection ?? null, query?.category ?? null, query?.sort ?? null, query?.finishes ?? null]);
}

/**
 * The answers that depend on the catalogue alone, kept once computed: the catalogue is read once per process and
 * frozen, and the stage and the language are part of every question, so a list, a collection's view or the search index is
 * the same for every request. Each is frozen before it is kept, so no request can change what another reads. Only answers
 * the catalogue holds are kept (a collection that exists, a list that is not empty): an address a visitor makes up costs a
 * lookup, never memory.
 */
function remembered(api: ContentApi): ContentApi {
  const kept = new Map<string, Promise<unknown>>();
  const keep = <R>(key: string, compute: () => Promise<R>, worth: (value: R) => boolean): Promise<R> => {
    const known = kept.get(key);
    if (known !== undefined) return known as Promise<R>;
    if (kept.size >= MAX_REMEMBERED) return compute();
    const answer = compute().then((value) => {
      if (!worth(value)) kept.delete(key);
      return deepFreeze(value) as R;
    });
    kept.set(key, answer);
    answer.catch(() => kept.delete(key));
    return answer;
  };
  const filled = (list: List<unknown>): boolean => list.total > 0;
  return {
    ...api,
    listCollections: (locale, query) => keep(`collections ${locale} ${queryKey(query)}`, () => api.listCollections(locale, query), filled),
    listProducts: (locale, query) => keep(`products ${locale} ${queryKey(query)}`, () => api.listProducts(locale, query), filled),
    getCollection: (locale, slug) => keep(`collection ${locale} ${slug}`, () => api.getCollection(locale, slug), (view) => view !== null),
    getSearchIndex: (locale) => keep(`search ${locale}`, () => api.getSearchIndex(locale), () => true),
  };
}

export function createContentApi(source: ContentSource, options: ContentApiOptions): ContentApi {
  return remembered(shownAt(options.stage, createStageApi(source, options)));
}

function createStageApi(source: ContentSource, options: ContentApiOptions): ContentApi {
  let catalog: Promise<Catalog> | null = null;
  const context = async (locale: Locale): Promise<Context> => {
    const checked = checkLocale(locale);
    if (catalog === null) {
      // One load for the questions asked together; one that failed is dropped, so the next question loads again.
      const attempt = loadCatalog(source, options.stage);
      catalog = attempt;
      attempt.catch(() => {
        if (catalog === attempt) catalog = null;
      });
    }
    return { locale: checked, catalog: await catalog, media: options.mediaBase ?? null };
  };
  const servedBySlug = async <T extends RoutedType>(type: T, slug: string) => {
    const found = await source.bySlug(type, slug);
    return found && isServed(found.status, options.stage) ? found : null;
  };

  return {
    async getSite(locale) {
      return siteView(await context(locale));
    },
    async getPage(locale, key) {
      if (!(PAGE_KEYS as readonly string[]).includes(key)) throw new RangeError(`content: "${String(key)}" is not a page key`);
      const ctx = await context(locale);
      // The catalogue keys each page record by its own key, so the record under `key` is that key's type.
      const page = ctx.catalog.pages.get(key) as PageRecords[typeof key] | undefined;
      return page ? pageView(ctx, key, page) : null;
    },
    async listBrands(locale, query) {
      const ctx = await context(locale);
      return listOf([...ctx.catalog.brand.values()].sort(sorter(ctx, query)).map((brand) => brandCard(ctx, brand)));
    },
    async getBrand(locale, slug) {
      const ctx = await context(locale);
      const brand = await servedBySlug("brand", slug);
      return brand ? brandView(ctx, brand) : null;
    },
    async listCollections(locale, query) {
      const ctx = await context(locale);
      const items = collectionsOf(
        ctx,
        (item) => (query?.brand === undefined || item.brand === query.brand) && (query?.category === undefined || item.category === query.category),
      );
      return listOf([...items].sort(sorter(ctx, query)).map((item) => collectionCard(ctx, item)));
    },
    async getCollection(locale, slug) {
      const ctx = await context(locale);
      const collection = await servedBySlug("collection", slug);
      return collection ? collectionView(ctx, collection) : null;
    },
    async listProducts(locale, query) {
      const ctx = await context(locale);
      const items = productsOf(
        ctx,
        (item) =>
          (query?.brand === undefined || item.brand === query.brand) &&
          (query?.collection === undefined || item.collection === query.collection) &&
          (query?.category === undefined || item.category === query.category),
      );
      const card = query?.finishes === true ? collectionProductCard : productCard;
      return listOf([...items].sort(sorter(ctx, query)).map((item) => card(ctx, item)));
    },
    async getProduct(locale, slug) {
      const ctx = await context(locale);
      const product = await servedBySlug("product", slug);
      return product ? productView(ctx, product) : null;
    },
    async getCategoryPhotograph(locale, category) {
      const ctx = await context(locale);
      // The listings' order read in Greek, so that both languages choose the same record (names may differ in collation).
      const order: Context = { ...ctx, locale: "el" };
      const cleared = (image: { readonly src: string | null; readonly rights: string }): boolean => image.src !== null && image.rights === "cleared";
      const collection = collectionsOf(order, (item) => item.category === category).find((item) => cleared(item.media.card));
      if (collection !== undefined) return imageView(ctx, collection.media.card);
      const product = productsOf(order, (item) => item.category === category).find((item) => cleared(item.media.card));
      return product === undefined ? null : imageView(ctx, product.media.card);
    },
    async listShowrooms(locale) {
      const ctx = await context(locale);
      const rooms = [...ctx.catalog.showroom.values()].sort(recommended(ctx, (room) => room.name[ctx.locale]));
      return listOf(rooms.map((room) => showroomView(ctx, room)));
    },
    async getShowroom(locale, slug) {
      const ctx = await context(locale);
      const showroom = await servedBySlug("showroom", slug);
      return showroom ? showroomView(ctx, showroom) : null;
    },
    async listStories(locale) {
      const ctx = await context(locale);
      const stories = [...ctx.catalog.story.values()].sort(recommended(ctx, (story) => story.id));
      return listOf(stories.map((story) => storyView(ctx, story)));
    },
    async getSearchIndex(locale) {
      return searchIndex(await context(locale));
    },
    async listSlugs(type) {
      if (!(ROUTED_TYPES as readonly string[]).includes(type)) {
        throw new RangeError(`content: "${String(type)}" has no pages (${ROUTED_TYPES.join(", ")})`);
      }
      return slugsOf((await context("el")).catalog, type);
    },
    async listRoutes() {
      return routeList((await context("el")).catalog);
    },
    async listBrandMarks() {
      // Every brand record, whatever its status: the logo files in public/brands/ are drawn at every stage, a brand the
      // publish gate holds back included (Home's band lists the owner's brands in code, components/pages/brands.ts), so
      // what its record says of its mark is read at every stage. Nothing else of a held-back record is read.
      return (await source.all("brand")).map((brand) => ({ slug: brand.slug, onInk: brand.logo?.onInk ?? true }));
    },
  };
}
