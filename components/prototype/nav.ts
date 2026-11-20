// The clickable prototype's addresses and category navigation (the user's change of plan, DECISIONS.md "Prototype").
// Only the requested pages exist; every other link leads to one shared page. The prototype's own addresses are kept here
// in their Greek form and given in the page's language by lib/content/routes.ts (round 17: the site is Greek and English,
// Greek at the root and English under /en), so a link inside an English page stays in English. Every builder takes the
// page's language; none is assembled anywhere else.
import type { ProductsPanelGroup } from "@/components/ds/SiteHeader";
import { demo } from "@/components/ds-preview/demo/data";
import type { LinkView } from "@/components/ds/types";
import { LOCALES, type Locale } from "@/lib/content/constants";
import { localizeHref } from "@/lib/content/routes";
import { siteTranslator } from "./messages";

/** The prototype's pages by name, at their Greek address; pageHref gives each in a language. */
const PATHS = {
  home: "/",
  tiles: "/categories/tiles",
  sanitary: "/categories/sanitary",
  taps: "/categories/taps",
  pierreVive: "/collections/pierre-vive",
  flow: "/products/flow",
  highline: "/products/dave-cabinet-highline",
  backwall: "/products/dave-cabinet-backwall",
  brands: "/brands",
  collections: "/collections",
  credits: "/credits",
  octoX: "/products/zucchetti-octo-x",
  itaca: "/collections/ceramica-cielo-itaca",
  nostromo: "/collections/fantini-nostromo",
  poetica: "/collections/scavolini-poetica",
  kitchen: "/kitchens/kover-kitchen-outdoor",
  contact: "/contact",
  enquiry: "/contact#enquiry",
  showrooms: "/showrooms",
  categories: "/#categories",
  soon: "/soon",
} as const;

export type PageName = keyof typeof PATHS;

/** A page of the prototype in the page's language: «/categories/tiles», «/en/categories/tiles». */
export function pageHref(name: PageName, locale: Locale): string {
  return localizeHref(PATHS[name], locale);
}

/** Whether an address is the shared «not built» page, in either language. */
export function isSoon(href: string): boolean {
  return LOCALES.some((locale) => href === pageHref("soon", locale));
}

/** A path of the prototype, written in Greek, in the page's language. */
const at = (path: string, locale: Locale): string => localizeHref(path, locale);

/** A showroom's own page, by its id (the record's slug): /showrooms/peristeri. */
export function showroomHref(id: string, locale: Locale): string {
  return at(`${PATHS.showrooms}/${id}`, locale);
}

/** The collections whose page is built from the demo dataset, by their id there (the address is /collections/<id>). */
export const COLLECTION_IDS = ["pierre-vive", "sensiterre"] as const;

/**
 * The demo collections that are now content records made by the digest step (round 13, task D), by their demo id: the
 * record's slug. Their one page is the record's; the old address leads there.
 */
export const DEMO_COLLECTIONS_NOW_RECORDS: Readonly<Record<string, string>> = { kore: "kronos-kore", giant: "kronos-giant", crush: "kronos-crush" };

/** A demo collection's page: its own, the record's that replaced it, or the shared page. */
export function collectionHref(id: string, locale: Locale): string {
  const record = DEMO_COLLECTIONS_NOW_RECORDS[id];
  if (record !== undefined) return at(`/collections/${record}`, locale);
  return (COLLECTION_IDS as readonly string[]).includes(id) ? at(`/collections/${id}`, locale) : pageHref("soon", locale);
}

/** A decor's page (round 11): the address names the collection and the decor, as the dataset's id writes it after its collection's prefix (pv-trace-mix). */
export interface DecorPage {
  readonly id: string;
  /** The product address's last segment: `pierre-vive-trace-mix`. */
  readonly slug: string;
  /** The title the search lists it under: the collection's name, then the decor's. */
  readonly searchName: string;
}

/** The decors of the collections that have a page, each with a thin product page of its own (/products/<slug>). */
export const DECOR_PAGES: readonly DecorPage[] = demo.collections
  .filter((collection) => (COLLECTION_IDS as readonly string[]).includes(collection.id))
  .flatMap((collection) =>
    (collection.decors ?? []).map((decor) => {
      const slug = `${collection.id}-${decor.id.replace(/^[a-z]+-/, "")}`;
      return { id: decor.id, slug, searchName: `${collection.name} ${decor.name}` };
    }),
  );

/** The decor a product address (its last segment) names, or undefined. */
export function decorPage(slug: string): DecorPage | undefined {
  return DECOR_PAGES.find((page) => page.slug === slug);
}

/** The models that have a page, by their id in the demo dataset (the address names the product in full), and the decors. */
const MODEL_PATHS: Readonly<Record<string, string>> = {
  highline: PATHS.highline,
  backwall: PATHS.backwall,
  flow: PATHS.flow,
  ...Object.fromEntries(DECOR_PAGES.map((page) => [page.id, `/products/${page.slug}`])),
};

export function modelHref(id: string, locale: Locale): string {
  const path = MODEL_PATHS[id];
  return path === undefined ? pageHref("soon", locale) : at(path, locale);
}

/** The brands whose page is built from the demo dataset (the address is /brands/<id>). */
export const BRAND_IDS = ["kronos", "florim"] as const;

/**
 * The brand records the synchronous links (brandHref) know of: the demo adapters' brands and the Brands list's. Since
 * round 17 the brand route serves every brand record (brand-pages.ts) and the list links them from the records
 * (brands.ts linkedBrands); this list no longer decides which brand has a page.
 */
export const RECORD_BRAND_IDS = ["zucchetti", "ceramica-cielo", "fantini", "scavolini"] as const;

/**
 * The collection addresses whose one canonical page stands elsewhere (CLAUDE.md: one canonical page per collection): Kore,
 * Giant and Crush, once demo pages, are their records' pages. Their /collections/<slug> address leads there with a
 * permanent redirect. Octo X's collection address is its record's own page again since the round 15 review (the user's
 * reference for the faucets page is Octo X's collection page); its configurator's product page, pageHref("octoX"), is
 * served as before. The Greek addresses; collectionElsewhere gives them in a language.
 */
export const COLLECTION_PAGES_ELSEWHERE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(DEMO_COLLECTIONS_NOW_RECORDS).map(([id, slug]) => [id, `/collections/${slug}`]),
);

/**
 * Where a slug's page stands when it is not the collection template, in the page's language, or undefined. Own entries
 * only: the slug comes from the address, and a name every object has (toString, constructor) is no entry.
 */
export function collectionElsewhere(slug: string, locale: Locale): string | undefined {
  return Object.hasOwn(COLLECTION_PAGES_ELSEWHERE, slug) ? at(COLLECTION_PAGES_ELSEWHERE[slug] ?? "", locale) : undefined;
}

/** A collection's page: /collections/<slug>, or the page that stands for it. */
export function collectionPageHref(slug: string, locale: Locale): string {
  return collectionElsewhere(slug, locale) ?? at(`/collections/${slug}`, locale);
}

/** The record collections whose products are kitchen compositions: they have no page of their own, the collection page shows them. */
const COMPOSITION_COLLECTION_IDS: readonly string[] = ["scavolini-poetica"];

export function isCompositionCollection(slug: string): boolean {
  return COMPOSITION_COLLECTION_IDS.includes(slug);
}

/** A composition's place on its collection page: its photograph carries the composition's slug as its id. */
export function compositionHref(slug: string, locale: Locale): string {
  return at(`${PATHS.poetica}#${slug}`, locale);
}

export function brandHref(id: string, locale: Locale): string {
  const hasPage = (BRAND_IDS as readonly string[]).includes(id) || (RECORD_BRAND_IDS as readonly string[]).includes(id);
  return hasPage ? at(`${PATHS.brands}/${id}`, locale) : pageHref("soon", locale);
}

/**
 * The eleven categories, in the system's order, then Αξεσουάρ, the family the owner added (round 17); each has a page in the
 * prototype (its records, or an empty one where the data has none).
 */
export const CATEGORY_IDS = ["tiles", "sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "shading", "kitchens", "parquet", "accessories"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

/**
 * The categories as the menu, the mobile navigation, the footer and Home list them, in Home's order: the eleven with a page,
 * and Terrazzo, the tile look the business carries as a category of its own (Euval), at its look's page; then Αξεσουάρ
 * (round 17), last, so that the entries before it keep their places.
 */
export const NAV_CATEGORY_IDS = ["tiles", "terrazzo", "sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "kitchens", "parquet", "shading", "accessories"] as const;
export type NavCategoryId = (typeof NAV_CATEGORY_IDS)[number];

/** Terrazzo's entry is named by the material, which both languages write so (the look itself is «Όψη terrazzo», «Terrazzo look»). */
const TERRAZZO = "Terrazzo";

/** The four spaces the catalogue can also be browsed by (spaces.ts holds their categories); the id is the slug. */
export const SPACE_IDS = ["bathroom", "kitchen", "floors-walls", "outdoor"] as const;
export type SpaceId = (typeof SPACE_IDS)[number];

export function spaceHref(id: SpaceId, locale: Locale): string {
  return at(`/spaces/${id}`, locale);
}

/** The sanitary ware sub-categories that have a page (Λεκάνες – Μπιντέ, Νιπτήρες, Μπανιέρες). */
export const SANITARY_SUBS = ["wc", "washbasins", "baths"] as const;
export type SanitarySub = (typeof SANITARY_SUBS)[number];

export function sanitarySubHref(sub: SanitarySub, locale: Locale): string {
  return at(`${PATHS.sanitary}/${sub}`, locale);
}

/** A category's page, or the shared page when the prototype has none. */
export function categoryHref(id: string, locale: Locale): string {
  return (CATEGORY_IDS as readonly string[]).includes(id) ? at(`/categories/${id}`, locale) : pageHref("soon", locale);
}

/** A tile look's page. */
export function tileSubHref(subId: string, locale: Locale): string {
  return at(`${PATHS.tiles}/${subId}`, locale);
}

/** A sub-category's page, or the shared page when the prototype has none. */
export function subCategoryHref(categoryId: string, subId: string, locale: Locale): string {
  if (categoryId === "tiles") return tileSubHref(subId, locale);
  return categoryId === "sanitary" && (SANITARY_SUBS as readonly string[]).includes(subId) ? sanitarySubHref(subId as SanitarySub, locale) : pageHref("soon", locale);
}

/** The one category list: id, label and address, pure and synchronous (Home adds the photographs and brands to it). */
export function navCategories(locale: Locale): readonly (LinkView & { readonly id: NavCategoryId })[] {
  return NAV_CATEGORY_IDS.map((id) =>
    id === "terrazzo" ? { id, label: TERRAZZO, href: tileSubHref("terrazzo", locale) } : { id, label: categoryLabel(id, locale), href: categoryHref(id, locale) },
  );
}

/**
 * A category's label in running text («Ρωτήστε μας για …», «Ask us about …»): lower case. A Greek label that starts in
 * Latin letters is a name (Terrazzo, Wellness) and keeps its capital; in English every category is a common noun.
 */
export function labelInSentence(label: string, locale: Locale): string {
  if (locale === "en") return label.toLocaleLowerCase("en");
  return /^[A-Za-z]/.test(label) ? label : label.toLocaleLowerCase("el");
}

/** The same list as plain links, for the mobile navigation and the footer. */
export function categoryNavLinks(locale: Locale): readonly LinkView[] {
  return navCategories(locale).map(({ label, href }) => ({ label, href }));
}

/** The demo's category, found by id; throws, naming it, when the dataset lacks it. */
function category(id: string): (typeof demo.categories)[number] {
  const found = demo.categories.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`The demo dataset has no category ${id}`);
  return found;
}

/** A demo label without the asterisk the system uses to mark a proposed Greek label. */
export function cleanLabel(label: string): string {
  return label.replace(/\*$/, "");
}

/**
 * The categories the owner added after the design system's eleven, which its demo dataset lacks (round 17: Αξεσουάρ). Their
 * names are messages, site.categories, in both languages (content/taxonomy/categories.json writes the same pair).
 */
const OWNER_CATEGORIES: ReadonlySet<string> = new Set(["accessories"]);

/** A category's label in the page's language: as the demo dataset writes it, or a category the owner added, as its message. */
export function categoryLabel(id: string, locale: Locale): string {
  return OWNER_CATEGORIES.has(id) ? siteTranslator(locale, "site.categories")(id) : category(id)[locale];
}

/** A sub-category's label in the page's language, as the demo dataset writes it; undefined when the category has no such sub-category. */
export function subCategoryLabel(categoryId: string, subId: string, locale: Locale): string | undefined {
  const sub = demo.categories.find((candidate) => candidate.id === categoryId)?.subs.find((candidate) => candidate.id === subId);
  return sub === undefined ? undefined : cleanLabel(sub[locale]);
}

/** The products panel's columns, as the system lays the categories out (tpl.megaMenu); Terrazzo is a title of its own under Πλακάκια. */
const PANEL_COLUMNS: readonly (readonly NavCategoryId[])[] = [
  ["tiles"],
  ["sanitary", "furniture", "mirrors", "enclosures", "accessories"],
  ["taps"],
  ["terrazzo", "parquet", "kitchens", "wellness", "radiators", "shading"],
];

/** The sub-category whose photograph the panel shows while its link is hovered, as the preview of its own id (Terrazzo). */
const SUB_PREVIEWS: ReadonlySet<string> = new Set(["terrazzo"]);

/** A category's sub-links that have a page: the faucet brands and uses have none yet and are left off. */
function panelLinks(id: NavCategoryId, locale: Locale): ProductsPanelGroup["links"] {
  const subs = demo.categories.find((candidate) => candidate.id === id)?.subs ?? [];
  return subs
    .map((sub) => ({ href: subCategoryHref(id, sub.id, locale), label: cleanLabel(sub[locale]), ...(SUB_PREVIEWS.has(sub.id) ? { previewId: sub.id } : {}) }))
    .filter((link) => !isSoon(link.href));
}

export function productsPanelColumns(locale: Locale): readonly (readonly ProductsPanelGroup[])[] {
  const entries = new Map(navCategories(locale).map((entry) => [entry.id, entry]));
  return PANEL_COLUMNS.map((ids) =>
    ids.map((id) => {
      const entry = entries.get(id);
      if (entry === undefined) throw new Error(`The category list has no ${id}`);
      return { id, title: { href: entry.href, label: entry.label }, links: panelLinks(id, locale) };
    }),
  );
}

/** The prototype page a search result leads to, by the record's name: its Greek address. */
const SEARCH_TARGETS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(DECOR_PAGES.map((page) => [page.searchName, `/products/${page.slug}`])),
  "Pierre Vive": PATHS.pierreVive,
  SensiTerre: "/collections/sensiterre",
  Kore: COLLECTION_PAGES_ELSEWHERE.kore ?? PATHS.soon,
  Giant: COLLECTION_PAGES_ELSEWHERE.giant ?? PATHS.soon,
  Crush: COLLECTION_PAGES_ELSEWHERE.crush ?? PATHS.soon,
  "Dave Cabinet Highline": PATHS.highline,
  "Dave Cabinet Backwall": PATHS.backwall,
  Flow: PATHS.flow,
  "Kover Kitchen Outdoor": PATHS.kitchen,
  Kronos: `${PATHS.brands}/kronos`,
  Florim: `${PATHS.brands}/florim`,
};

/** A search result's page in the page's language, or undefined when the prototype has none: such a result is left out of the index, never sent to the shared page. */
export function searchHref(name: string, locale: Locale): string | undefined {
  const path = Object.hasOwn(SEARCH_TARGETS, name) ? SEARCH_TARGETS[name] : undefined;
  return path === undefined ? undefined : at(path, locale);
}

/**
 * Whether a collection a record names has a page of the collection template: every demo collection and every served
 * collection record does (the route serves them all), except those whose page stands elsewhere.
 */
export function hasCollectionPage(slug: string): boolean {
  return COLLECTION_PAGES_ELSEWHERE[slug] === undefined;
}
