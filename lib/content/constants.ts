// The names lib/content shares: languages, stages, record types, page keys and the closed lists of SITE_PLAN.md 2.2.
// Pure, with no Zod and no Node built-ins, so that routes.ts, which client components may import, can use it.

export const LOCALES = ["el", "en"] as const;
export type Locale = (typeof LOCALES)[number];
/** Greek is served at the root, English under /en (SITE_PLAN.md 1.3). */
export const DEFAULT_LOCALE: Locale = "el";

/** SITE_PLAN.md 2.8, Stages: review renders everything; production serves only published records. */
export const STAGES = ["review", "production"] as const;
export type Stage = (typeof STAGES)[number];

export const STATUSES = ["placeholder", "review", "published"] as const;
export type Status = (typeof STATUSES)[number];

export const ENTITY_TYPES = ["brand", "collection", "product", "showroom", "story"] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

/** The record types that own a page; a story has no route in this iteration (SITE_PLAN.md 1.3, Reserved). */
export const ROUTED_TYPES = ["brand", "collection", "product", "showroom"] as const;
export type RoutedType = (typeof ROUTED_TYPES)[number];

/** Folder of each record type under content/ (SITE_PLAN.md 2.9). */
export const ENTITY_FOLDERS: Readonly<Record<EntityType, string>> = {
  brand: "brands",
  collection: "collections",
  product: "products",
  showroom: "showrooms",
  story: "moodboard",
};

export const PAGE_KEYS = ["home", "brands", "collections", "products", "moodboard", "showrooms", "about", "contact", "privacy"] as const;
export type PageKey = (typeof PAGE_KEYS)[number];

/**
 * The pages the site serves whether or not content/ holds their record (round 17): Home, the Brands, Collections and
 * Showrooms indexes and Contact are built from the records of other types and the site's messages. A link to one of them
 * resolves without a page record; the other keys (Products, Moodboard, About, Privacy) have no page until their record and template
 * exist (SITE_PLAN.md 2.6).
 */
export const SERVED_PAGE_KEYS: readonly PageKey[] = ["home", "brands", "collections", "showrooms", "contact"];

export const ENQUIRY_TYPES = ["info", "samples", "project", "showroom"] as const;
export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

export const DOWNLOAD_TYPES = ["PDF", "DWG", "DXF", "3DS", "ZIP"] as const;
export type DownloadType = (typeof DOWNLOAD_TYPES)[number];

export const DOWNLOAD_STATUSES = ["available", "request"] as const;
export type DownloadStatus = (typeof DOWNLOAD_STATUSES)[number];

export const OPTION_STATUSES = ["documented", "unavailable", "unknown"] as const;
export type OptionStatus = (typeof OPTION_STATUSES)[number];

export const IMAGE_RIGHTS = ["cleared", "review", "none"] as const;
export type ImageRights = (typeof IMAGE_RIGHTS)[number];

export const APPLICATIONS = ["floor", "wall", "outdoor", "pool", "worktop"] as const;
export type Application = (typeof APPLICATIONS)[number];

export const FORMAT_GROUPS = ["slab", "tile", "small", "brick"] as const;
export type FormatGroup = (typeof FORMAT_GROUPS)[number];

export const IMAGE_MODES = ["context", "isolated"] as const;
export type ImageMode = (typeof IMAGE_MODES)[number];

/** Where the enquiry forms' consent sentence (site/settings.json, enquiry.consent) links the Privacy page (round 17). */
export const PRIVACY_MARKER = "{privacy}";

/** The literal that marks copy which is not a confirmed fact (SITE_PLAN.md 2.8, Placeholders). */
export const PLACEHOLDER = "[PLACEHOLDER]";

/** Slugs and ids: lowercase, hyphens, at most 64 characters (SITE_PLAN.md 1.3). */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SLUG_MAX_LENGTH = 64;

/** The key of `formats` and of `material`'s inner maps when a collection has no surfaces (SITE_PLAN.md 2.4). */
export const NO_SURFACE = "_";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/**
 * The uses a fitting's record may list (S-04), in the fittings page's order: what the maker's type line names, so that a
 * mixer for washbasin and bathtub stands in both groups. A record that lists none is grouped by its type line's words.
 */
export const PRODUCT_USES = ["basin", "bidet", "shower", "bath", "kitchen"] as const;
export type ProductUse = (typeof PRODUCT_USES)[number];
