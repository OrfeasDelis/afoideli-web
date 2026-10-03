// Every record of a content set with its file and the status that governs it, and the lookups the rules share.
// Records are looked up by file name: the file name is the id (SITE_PLAN.md 1.3), so a record whose `id` field
// disagrees is reported once by rule 1 and references to it still resolve.
import { ENTITY_TYPES } from "../constants.ts";
import type { EntityType, PageKey, Status } from "../constants.ts";
import type { EntityRecords, PageRecords } from "../schemas/index.ts";
import type { ContentSet } from "../source.ts";

export type RecordKind = EntityType | "page" | "settings" | "navigation" | "redirects" | "categories";

export interface RecordEntry {
  readonly file: string;
  readonly kind: RecordKind;
  /** The record's status; site/navigation.json is governed by the site's. Null for files without one. */
  readonly status: Status | null;
  readonly data: unknown;
}

/** "brands/brand-a.json" -> "brand-a". */
export function fileId(file: string): string {
  return file.slice(file.lastIndexOf("/") + 1).replace(/\.json$/, "");
}

export function recordsOf(content: ContentSet): RecordEntry[] {
  const siteStatus = content.settings.data.status;
  return [
    { file: content.settings.file, kind: "settings", status: siteStatus, data: content.settings.data },
    { file: content.navigation.file, kind: "navigation", status: siteStatus, data: content.navigation.data },
    ...(content.redirects ? [{ file: content.redirects.file, kind: "redirects" as const, status: null, data: content.redirects.data }] : []),
    ...(content.categories ? [{ file: content.categories.file, kind: "categories" as const, status: null, data: content.categories.data }] : []),
    ...content.pages.map((page) => ({ file: page.file, kind: "page" as const, status: page.data.status, data: page.data })),
    ...ENTITY_TYPES.flatMap((type) =>
      content.entities[type].map((entry) => ({ file: entry.file, kind: type, status: entry.data.status, data: entry.data as unknown })),
    ),
  ];
}

export interface ContentIndex {
  readonly entities: { readonly [T in EntityType]: ReadonlyMap<string, EntityRecords[T]> };
  readonly pages: ReadonlyMap<PageKey, PageRecords[PageKey]>;
}

export function indexOf(content: ContentSet): ContentIndex {
  const entities = Object.fromEntries(
    ENTITY_TYPES.map((type) => [type, new Map(content.entities[type].map((entry) => [fileId(entry.file), entry.data]))]),
  ) as unknown as ContentIndex["entities"];
  return { entities, pages: new Map(content.pages.map((page) => [fileId(page.file) as PageKey, page.data])) };
}
