// A ContentSource over a validated, deep-frozen content set: what the JSON and memory adapters serve once they
// have read and checked their files. Lookups by slug are precomputed; every answer is a frozen stored record.
import { ENTITY_TYPES } from "../constants.ts";
import type { EntityType, PageKey } from "../constants.ts";
import { deepFreeze } from "../freeze.ts";
import type { EntityRecords, PageRecords } from "../schemas/index.ts";
import type { ContentSet, ContentSource, SiteRecord } from "../source.ts";

type Lists = { readonly [T in EntityType]: readonly EntityRecords[T][] };
type BySlug = { readonly [T in EntityType]: ReadonlyMap<string, EntityRecords[T]> };

export function createStore(content: ContentSet): ContentSource {
  const site: SiteRecord = deepFreeze({ ...content.settings.data, navigation: content.navigation.data });
  const pages: ReadonlyMap<PageKey, PageRecords[PageKey]> = new Map(content.pages.map((page) => [page.data.key, page.data]));
  const lists = Object.fromEntries(
    ENTITY_TYPES.map((type) => [type, Object.freeze(content.entities[type].map((entry) => entry.data))]),
  ) as unknown as Lists;
  const bySlug = Object.fromEntries(
    ENTITY_TYPES.map((type) => [type, new Map(content.entities[type].map((entry) => [entry.data.slug, entry.data]))]),
  ) as unknown as BySlug;
  return {
    site: async () => site,
    page: async <K extends PageKey>(key: K) => (pages.get(key) ?? null) as PageRecords[K] | null,
    all: async <T extends EntityType>(type: T) => lists[type],
    bySlug: async <T extends EntityType>(type: T, slug: string) => bySlug[type].get(slug) ?? null,
  };
}
