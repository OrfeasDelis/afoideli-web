// SITE_PLAN.md 2.11, Source and adapters: a ContentSource returns stored records (sources/json.ts reads content/,
// sources/memory.ts serves fixtures, a WordPress adapter comes later). Every adapter validates with the same schemas
// and integrity pass, and the pure resolvers turn its records into views, so every adapter yields identical views.
import type { EntityType, PageKey } from "./constants.ts";
import type { Categories, EntityRecords, PageRecords, Redirects, Site, SiteNavigation, SiteSettings, Synonyms } from "./schemas/index.ts";

/** A validated record and the content-relative file it came from. */
export interface Stored<T> {
  readonly file: string;
  readonly data: T;
}

/** Everything under content/, validated: the input of the integrity pass and of every adapter. */
export interface ContentSet {
  readonly settings: Stored<SiteSettings>;
  readonly navigation: Stored<SiteNavigation>;
  readonly redirects: Stored<Redirects> | null;
  readonly categories: Stored<Categories> | null;
  /** The search's synonyms (wave 8, BR-03); the file is optional. */
  readonly synonyms: Stored<Synonyms> | null;
  readonly pages: readonly Stored<PageRecords[PageKey]>[];
  readonly entities: { readonly [T in EntityType]: readonly Stored<EntityRecords[T]>[] };
}

/** The site record an adapter serves: site/settings.json with site/navigation.json as `navigation`. */
export type SiteRecord = Site;

export interface ContentSource {
  site(): Promise<SiteRecord>;
  /** The page record, or null when content/ has none for the key. */
  page<K extends PageKey>(key: K): Promise<PageRecords[K] | null>;
  /** Every record of the type, in file order. */
  all<T extends EntityType>(type: T): Promise<readonly EntityRecords[T][]>;
  /** The record of the type with this slug, or null. */
  bySlug<T extends EntityType>(type: T, slug: string): Promise<EntityRecords[T] | null>;
}
