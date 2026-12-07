// The data layer templates import: `import { getProduct } from "@/lib/content"`, and nothing else for content (an
// ESLint rule in eslint.config.mjs enforces it). The one module of lib/content marked server-only, so the schemas, the
// checks and the adapters also run from the command line and in tests. The adapter is the one CONTENT_SOURCE names, at
// the stage SITE_STAGE names; it is created on first use and reads content/ once per server process: caching stays
// inside the layer.
import "server-only";
import { join } from "node:path";
import { getEnv } from "../env.ts";
import type { Env } from "../env.ts";
import { mediaAddress } from "../media-base.ts";
import { createContentApi } from "./api.ts";
import type { ContentApi } from "./api.ts";
import { readErrorContact } from "./error-contact.ts";
import type { ErrorContact } from "./error-contact.ts";
import type { Locale, PageKey, RoutedType, Stage } from "./constants.ts";
import type { ContentSource } from "./source.ts";
import { createJsonSource } from "./sources/json.ts";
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

export type * from "./views.ts";
export type { Application, EnquiryType, EntityType, ImageMode, Locale, OptionStatus, PageKey, ProductUse, RoutedType } from "./constants.ts";
export type { ErrorContact, ErrorShowroom } from "./error-contact.ts";

let api: ContentApi | null = null;

/**
 * The adapter CONTENT_SOURCE names, over the project's content/ and its picture list (generated/media-manifest.json,
 * MEDIA_MANIFEST_PATH): never public/, whose pictures need not be on the server's disk. Both paths are written out, so
 * that the build's traces name the folder and the file, and a host that packages the traced files alone (Vercel) has them.
 */
function createSource(env: Env): ContentSource {
  const root = process.cwd();
  switch (env.CONTENT_SOURCE) {
    case "json":
      return createJsonSource({ contentDir: join(root, "content"), manifestFile: join(root, "generated", "media-manifest.json"), stage: env.SITE_STAGE });
  }
}

function content(): ContentApi {
  if (api === null) {
    const env = getEnv();
    api = createContentApi(createSource(env), { stage: env.SITE_STAGE, mediaBase: env.MEDIA_BASE_URL });
  }
  return api;
}

/**
 * The address the pages write for a picture named outside the records, by its path under public/media: the configurators'
 * own data (configurator-data/), whose pictures are the site's files too. Under /media/, the picture store's with
 * MEDIA_BASE_URL set (lib/media-base.ts), else the path itself, as every view's pictures are written; read once per call,
 * for the many pictures of one page.
 */
export function pictureAddresses(): (path: string) => string {
  const base = getEnv().MEDIA_BASE_URL;
  return (path) => mediaAddress(base, path);
}

/**
 * The stage the site serves: review renders every record, production published records alone. What the content layer
 * serves is decided by it; the lists that are not records (the original design package's demo data, in
 * components/pages/demo-catalogue.ts) read it too, so that they are never served past the review stage.
 */
export function getStage(): Stage {
  return getEnv().SITE_STAGE;
}

export async function getSite(locale: Locale): Promise<SiteView> {
  return content().getSite(locale);
}

/** The page record's view, or null when content/ has none or the stage hides it. */
export async function getPage<K extends PageKey>(locale: Locale, key: K): Promise<PageView<K> | null> {
  return content().getPage(locale, key);
}

export async function listBrands(locale: Locale, query?: ListQuery): Promise<List<BrandCard>> {
  return content().listBrands(locale, query);
}

export async function getBrand(locale: Locale, slug: string): Promise<BrandView | null> {
  return content().getBrand(locale, slug);
}

export async function listCollections(locale: Locale, query?: ListQuery): Promise<List<CollectionCard>> {
  return content().listCollections(locale, query);
}

export async function getCollection(locale: Locale, slug: string): Promise<CollectionView | null> {
  return content().getCollection(locale, slug);
}

export async function listProducts(locale: Locale, query?: ListQuery): Promise<List<ProductCard>> {
  return content().listProducts(locale, query);
}

export async function getProduct(locale: Locale, slug: string): Promise<ProductView | null> {
  return content().getProduct(locale, slug);
}

/**
 * The photograph a category stands for: the card photograph of its first collection that has one with its rights
 * cleared, else that of its first such product, in the listings' order (a record's order, then its name, then its id)
 * read in Greek, so that both languages show the same record; null when the stage serves no such record.
 */
export async function getCategoryPhotograph(locale: Locale, category: string): Promise<ImageView | null> {
  return content().getCategoryPhotograph(locale, category);
}

export async function listShowrooms(locale: Locale): Promise<List<ShowroomView>> {
  return content().listShowrooms(locale);
}

export async function getShowroom(locale: Locale, slug: string): Promise<ShowroomView | null> {
  return content().getShowroom(locale, slug);
}

export async function listStories(locale: Locale): Promise<List<StoryView>> {
  return content().listStories(locale);
}

/** Brands, collections and products: name, meta line, href, thumbnail. */
export async function getSearchIndex(locale: Locale): Promise<readonly SearchEntry[]> {
  return content().getSearchIndex(locale);
}

/** The slugs of the served records of a type, for generateStaticParams. */
export async function listSlugs(type: RoutedType): Promise<readonly string[]> {
  return content().listSlugs(type);
}

/**
 * What the site-wide error page offers when the site's frame cannot be served: the company's email and each showroom's
 * name and phones. The content layer's own while the content serves; when it fails its check, the site record and the
 * showroom records read and checked alone (error-contact.ts), so a fault elsewhere leaves the shop's phones on the error
 * page; null when no record serves. It never throws: the error page must not fail with the page it stands in for.
 */
export async function getErrorContact(locale: Locale): Promise<ErrorContact | null> {
  try {
    const [site, showrooms] = await Promise.all([getSite(locale), listShowrooms(locale)]);
    return { email: site.company.email, showrooms: showrooms.items.map((room) => ({ name: room.name, phones: room.phones })) };
  } catch {
    try {
      return await readErrorContact(join(process.cwd(), "content"), locale, getEnv().SITE_STAGE);
    } catch {
      return null;
    }
  }
}

/** Every content route with its el, en and x-default addresses, for the sitemap; never the preview route. */
export async function listRoutes(): Promise<readonly RouteEntry[]> {
  return content().listRoutes();
}

/**
 * What each brand record says of its maker's mark: whether it can stand in paper on Home's ink band. Every brand record
 * at every stage, since the logo files are drawn at every stage; nothing else of a record the stage hides is read.
 */
export async function listBrandMarks(): Promise<readonly BrandMark[]> {
  return content().listBrandMarks();
}
