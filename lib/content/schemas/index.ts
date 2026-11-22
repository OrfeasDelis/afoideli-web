// The schema of every content file, chosen by the file's place under content/ (SITE_PLAN.md 2.9), and the stored
// types inferred from the schemas. validateFile reports each Zod issue as a problem with the file and the field path.
import type { z } from "zod";
import { ENTITY_FOLDERS, ENTITY_TYPES, PAGE_KEYS } from "../constants.ts";
import type { EntityType, PageKey } from "../constants.ts";
import type { DeepReadonly } from "../freeze.ts";
import { problem } from "../problems.ts";
import type { PathSegment, Problem } from "../problems.ts";
import { AboutPageSchema, ContactPageSchema, HomePageSchema, PageBaseSchema, PrivacyPageSchema } from "./pages.ts";
import { BrandSchema, CollectionSchema, MoodboardStorySchema, ProductSchema, ShowroomSchema } from "./records.ts";
import type * as shared from "./shared.ts";
import { CategoriesSchema, CategorySchema, RedirectSchema, RedirectsSchema, SiteNavigationSchema, SiteSettingsSchema, SynonymsSchema } from "./site.ts";

export * from "./pages.ts";
export * from "./records.ts";
export * from "./shared.ts";
export * from "./site.ts";

// ---------------------------------------------------------------- stored types

type Stored<S extends z.ZodType> = DeepReadonly<z.output<S>>;

export type Localized = Stored<typeof shared.Localized>;
export type Text = Stored<typeof shared.Text>;
export type Source = Stored<typeof shared.Source>;
export type EntityRef = Stored<typeof shared.EntityRef>;
export type LinkTarget = Stored<typeof shared.LinkTarget>;
export type Action = Stored<typeof shared.Action>;
export type NavItem = Stored<typeof shared.NavItem>;
export type ShownRow = Stored<typeof shared.ShownRow>;
export type ImageRef = Stored<typeof shared.ImageRef>;
export type Option = Stored<typeof shared.Option>;
export type Surface = Stored<typeof shared.Surface>;
export type ProductOption = Stored<typeof shared.ProductOption>;
export type MaterialImage = Stored<typeof shared.MaterialImage>;
export type FormatRow = Stored<typeof shared.FormatRow>;
export type FormatLegend = Stored<typeof shared.FormatLegend>;
export type SpecRow = Stored<typeof shared.SpecRow>;
export type TechTable = Stored<typeof shared.TechTable>;
export type Download = Stored<typeof shared.Download>;
export type SetScope = Stored<typeof shared.SetScope>;
export type EditorialBlock = Stored<typeof shared.EditorialBlock>;

export type Brand = Stored<typeof BrandSchema>;
export type Collection = Stored<typeof CollectionSchema>;
export type Product = Stored<typeof ProductSchema>;
export type Showroom = Stored<typeof ShowroomSchema>;
export type MoodboardStory = Stored<typeof MoodboardStorySchema>;

export type HomePage = Stored<typeof HomePageSchema>;
export type AboutPage = Stored<typeof AboutPageSchema>;
export type ContactPage = Stored<typeof ContactPageSchema>;
export type PrivacyPage = Stored<typeof PrivacyPageSchema>;
/** The record of an index page (brands, collections, products, moodboard, showrooms): PageBase alone. */
export type PageBase = Stored<typeof PageBaseSchema>;
export type PageRecord = HomePage | AboutPage | ContactPage | PrivacyPage | PageBase;

export type SiteSettings = Stored<typeof SiteSettingsSchema>;
export type SiteNavigation = Stored<typeof SiteNavigationSchema>;
/** `Site` as SITE_PLAN.md 2.6 declares it: site/settings.json with site/navigation.json as `navigation`. */
export type Site = SiteSettings & { readonly navigation: SiteNavigation };
export type Redirect = Stored<typeof RedirectSchema>;
export type Redirects = Stored<typeof RedirectsSchema>;
export type Category = Stored<typeof CategorySchema>;
export type Categories = Stored<typeof CategoriesSchema>;
export type Synonyms = Stored<typeof SynonymsSchema>;

export interface EntityRecords {
  readonly brand: Brand;
  readonly collection: Collection;
  readonly product: Product;
  readonly showroom: Showroom;
  readonly story: MoodboardStory;
}

export interface PageRecords {
  readonly home: HomePage;
  readonly brands: PageBase;
  readonly collections: PageBase;
  readonly products: PageBase;
  readonly moodboard: PageBase;
  readonly showrooms: PageBase;
  readonly about: AboutPage;
  readonly contact: ContactPage;
  readonly privacy: PrivacyPage;
}

// ---------------------------------------------------------------- files

export type FileKind =
  | { readonly kind: "settings" }
  | { readonly kind: "navigation" }
  | { readonly kind: "redirects" }
  | { readonly kind: "categories" }
  | { readonly kind: "synonyms" }
  | { readonly kind: "page"; readonly key: PageKey }
  | { readonly kind: "entity"; readonly type: EntityType; readonly id: string };

const FIXED_FILES: Readonly<Record<string, FileKind>> = {
  "site/settings.json": { kind: "settings" },
  "site/navigation.json": { kind: "navigation" },
  "site/redirects.json": { kind: "redirects" },
  "site/synonyms.json": { kind: "synonyms" },
  "taxonomy/categories.json": { kind: "categories" },
};

const TYPE_OF_FOLDER: ReadonlyMap<string, EntityType> = new Map(ENTITY_TYPES.map((type) => [ENTITY_FOLDERS[type], type]));

export const CONTENT_FILE_FORMS =
  "site/settings.json, site/navigation.json, site/redirects.json, site/synonyms.json, taxonomy/categories.json, pages/<page key>.json " +
  `or <${ENTITY_TYPES.map((type) => ENTITY_FOLDERS[type]).join("|")}>/<id>.json`;

function isPageKey(value: string): value is PageKey {
  return (PAGE_KEYS as readonly string[]).includes(value);
}

/** What a content-relative path holds, or null when it is not a content file (folders are flat, SITE_PLAN.md 2.9). */
export function classifyFile(file: string): FileKind | null {
  const fixed = FIXED_FILES[file];
  if (fixed) return fixed;
  const match = /^([a-z]+)\/([^/]+)\.json$/.exec(file);
  if (!match) return null;
  const [, folder = "", name = ""] = match;
  if (folder === "pages") return isPageKey(name) ? { kind: "page", key: name } : null;
  const type = TYPE_OF_FOLDER.get(folder);
  return type ? { kind: "entity", type, id: name } : null;
}

const ENTITY_SCHEMAS: Readonly<Record<EntityType, z.ZodType>> = {
  brand: BrandSchema,
  collection: CollectionSchema,
  product: ProductSchema,
  showroom: ShowroomSchema,
  story: MoodboardStorySchema,
};

const PAGE_SCHEMAS: Readonly<Partial<Record<PageKey, z.ZodType>>> = {
  home: HomePageSchema,
  about: AboutPageSchema,
  contact: ContactPageSchema,
  privacy: PrivacyPageSchema,
};

function schemaFor(kind: FileKind): z.ZodType {
  switch (kind.kind) {
    case "settings":
      return SiteSettingsSchema;
    case "navigation":
      return SiteNavigationSchema;
    case "redirects":
      return RedirectsSchema;
    case "categories":
      return CategoriesSchema;
    case "synonyms":
      return SynonymsSchema;
    case "page":
      return PAGE_SCHEMAS[kind.key] ?? PageBaseSchema;
    case "entity":
      return ENTITY_SCHEMAS[kind.type];
  }
}

export type Validation = { readonly ok: true; readonly data: unknown } | { readonly ok: false; readonly problems: readonly Problem[] };

function pathOf(path: readonly PropertyKey[]): PathSegment[] {
  return path.map((segment) => (typeof segment === "symbol" ? String(segment) : segment));
}

function toProblems(file: string, issue: z.core.$ZodIssue): Problem[] {
  if (issue.code === "unrecognized_keys") {
    return issue.keys.map((key) => problem(file, [...pathOf(issue.path), key], "schema", "unknown key"));
  }
  return [problem(file, pathOf(issue.path), "schema", issue.message)];
}

/** Parses one file with its schema: the parsed record, or every issue as a problem with its field path. */
export function validateFile(file: string, kind: FileKind, value: unknown): Validation {
  const result = schemaFor(kind).safeParse(value, {
    // A missing key is "required", whatever its type: an unknown value is null, never omitted (2.7, item 14).
    error: (issue) => (issue.input === undefined ? "required" : undefined),
  });
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, problems: result.error.issues.flatMap((issue) => toProblems(file, issue)) };
}
