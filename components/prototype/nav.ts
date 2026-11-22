// The clickable prototype's addresses and category navigation (the user's change of plan, DECISIONS.md "Prototype").
// A page the site does not have is named by the address "/soon", which every list filters out (isSoon) and no page links
// to: the shared «not built yet» page it once led to is gone since Moodboard, its last link, left the menu (round 17, D-06). The prototype's own addresses are kept here
// in their Greek form and given in the page's language by lib/content/routes.ts (round 17: the site is Greek and English,
// Greek at the root and English under /en), so a link inside an English page stays in English. Every builder takes the
// page's language; none is assembled anywhere else. Round 17 (R-11): the categories, their labels and their sub-categories
// are content/taxonomy/categories.json's (lib/content/taxonomy.ts), not the design system's demo dataset, so a category the
// taxonomy adds has its page and its place in the lists with no code; the addresses of the pages built from the demo
// dataset are demo-addresses.ts's.
import type { ProductsPanelGroup } from "@/components/ds/SiteHeader";
import type { LinkView } from "@/components/ds/types";
import { LOCALES, type Locale } from "@/lib/content/constants";
import { localizeHref } from "@/lib/content/routes";
import { category as taxonomyCategory, taxonomy } from "@/lib/content/taxonomy";

/** The prototype's pages by name, at their Greek address; pageHref gives each in a language. */
const PATHS = {
  home: "/",
  tiles: "/categories/tiles",
  sanitary: "/categories/sanitary",
  taps: "/categories/taps",
  brands: "/brands",
  collections: "/collections",
  credits: "/credits",
  octoX: "/products/zucchetti-octo-x",
  itaca: "/collections/ceramica-cielo-itaca",
  nostromo: "/collections/fantini-nostromo",
  poetica: "/collections/scavolini-poetica",
  contact: "/contact",
  enquiry: "/contact#enquiry",
  showrooms: "/showrooms",
  categories: "/#categories",
  soon: "/soon",
  // Wave 8 (BR-02): the search's results page, /search?q=…; its document is served under it (searchIndexHref).
  search: "/search",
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

/**
 * The search document's address in a language, named by its version (wave 8, RD-02): /search/index/<version>. A new version
 * is a new address, so the browser may keep the one it loaded for as long as that version stands.
 */
export function searchIndexHref(version: string, locale: Locale): string {
  return at(`${PATHS.search}/index/${version}`, locale);
}

/** A showroom's own page, by its id (the record's slug): /showrooms/peristeri. */
export function showroomHref(id: string, locale: Locale): string {
  return at(`${PATHS.showrooms}/${id}`, locale);
}

/**
 * The demo collections that are now content records made by the digest step (round 13, task D), by their demo id: the
 * record's slug. Their one page is the record's; the old address leads there.
 */
export const DEMO_COLLECTIONS_NOW_RECORDS: Readonly<Record<string, string>> = {
  kore: "kronos-kore",
  giant: "kronos-giant",
  crush: "kronos-crush",
  "pierre-vive": "kronos-pierre-vive",
  sensiterre: "florim-sensiterre",
};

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

// ---------------------------------------------------------------- the categories (content/taxonomy/categories.json)

/** A category's id; the taxonomy holds them, so any string may name one. */
export type CategoryId = string;
/** An entry of the category list: a category's id. */
export type NavCategoryId = string;

/**
 * The order the menu, the mobile navigation, the footer and Home list the categories in (the owner's, round 12), Αξεσουάρ
 * (round 17) last; Φυσικά υλικά right after Πλακάκια, where Terrazzo stood until the owner moved terrazzo under it (his
 * answer of 2026-11-22: real terrazzo is «Φυσικό terrazzo», and «Όψη terrazzo» stays a tile look for tiles that imitate
 * it), and Πάνελ τοίχου after Παρκέ, the other finish of wood (wave 5). It only orders: an entry the taxonomy lacks is left
 * out, and a category the taxonomy adds later comes after these, in the taxonomy's order.
 */
const NAV_ORDER: readonly NavCategoryId[] = ["tiles", "natural-materials", "sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "kitchens", "parquet", "wall-panels", "shading", "accessories"];

/** The taxonomy's categories, in its order (each has a page, /categories/<id>). */
export function categoryIds(): readonly CategoryId[] {
  return taxonomy("el").map((entry) => entry.id);
}

/** Whether the taxonomy holds the category. */
export function isCategory(id: string): boolean {
  return taxonomyCategory(id, "el") !== undefined;
}

/** The entries of the category list, in NAV_ORDER, then any category the taxonomy adds. */
export function navCategoryIds(): readonly NavCategoryId[] {
  const ids = categoryIds();
  return [...NAV_ORDER.filter((id) => ids.includes(id)), ...ids.filter((id) => !NAV_ORDER.includes(id))];
}

/** The four spaces the catalogue can also be browsed by (spaces.ts holds their categories); the id is the slug. */
export const SPACE_IDS = ["bathroom", "kitchen", "floors-walls", "outdoor"] as const;
export type SpaceId = (typeof SPACE_IDS)[number];

export function spaceHref(id: SpaceId, locale: Locale): string {
  return at(`/spaces/${id}`, locale);
}

/**
 * The categories whose sub-categories have pages of their own: the tile looks, the sanitary ware's three, and the natural
 * materials' terrazzo and surfaces (wave 6, so that terrazzo stands under Natural materials in the menu and on a page).
 */
const SUB_PAGE_CATEGORIES: ReadonlySet<string> = new Set(["tiles", "sanitary", "natural-materials"]);

/** Whether a category's sub-categories have pages of their own (/categories/<category>/<sub>). */
export function hasSubPages(categoryId: string): boolean {
  return SUB_PAGE_CATEGORIES.has(categoryId);
}

/** A sanitary ware sub-category id (Λεκάνες – Μπιντέ, Νιπτήρες, Μπανιέρες, as the taxonomy names them). */
export type SanitarySub = string;

/** The sanitary ware's sub-categories, in the taxonomy's order. */
export function sanitarySubs(): readonly SanitarySub[] {
  return (taxonomyCategory("sanitary", "el")?.subs ?? []).map((sub) => sub.id);
}

export function sanitarySubHref(sub: SanitarySub, locale: Locale): string {
  return at(`${PATHS.sanitary}/${sub}`, locale);
}

/** A category's page, or the shared page when the taxonomy has no such category. */
export function categoryHref(id: string, locale: Locale): string {
  return isCategory(id) ? at(`/categories/${id}`, locale) : pageHref("soon", locale);
}

/** A tile look's page. */
export function tileSubHref(subId: string, locale: Locale): string {
  return at(`${PATHS.tiles}/${subId}`, locale);
}

/** Whether the taxonomy files the sub-category under the category. */
function isSub(categoryId: string, subId: string): boolean {
  return taxonomyCategory(categoryId, "el")?.subs.some((sub) => sub.id === subId) === true;
}

/** A sub-category's page, /categories/<category>/<sub>, or the shared page when it has none (the faucet brands and uses, a sub the taxonomy lacks). */
export function subCategoryHref(categoryId: string, subId: string, locale: Locale): string {
  if (!SUB_PAGE_CATEGORIES.has(categoryId) || !isSub(categoryId, subId)) return pageHref("soon", locale);
  return at(`/categories/${categoryId}/${subId}`, locale);
}

/** A category's label in the page's language, as the taxonomy writes it; throws, naming it, for an id the taxonomy lacks. */
export function categoryLabel(id: string, locale: Locale): string {
  const found = taxonomyCategory(id, locale);
  if (found === undefined) throw new Error(`The taxonomy has no category ${id}`);
  return found.label;
}

/** A sub-category's label in the page's language, as the taxonomy writes it; undefined when the category has no such sub-category. */
export function subCategoryLabel(categoryId: string, subId: string, locale: Locale): string | undefined {
  return taxonomyCategory(categoryId, locale)?.subs.find((sub) => sub.id === subId)?.label;
}

/** An entry of the category list: id, label and address, pure and synchronous (Home adds the photographs and brands to it). */
export type NavCategory = LinkView & { readonly id: NavCategoryId };

/** One entry of the list in the page's language. */
function navCategory(id: NavCategoryId, locale: Locale): NavCategory {
  return { id, label: categoryLabel(id, locale), href: categoryHref(id, locale) };
}

/** The one category list: id, label and address, in the list's order. */
export function navCategories(locale: Locale): readonly NavCategory[] {
  return navCategoryIds().map((id) => navCategory(id, locale));
}

/**
 * A category's label in running text («Ρωτήστε μας για …», «Ask us about …»): lower case. A Greek label that starts in
 * Latin letters is a name (Wellness) and keeps its capital; in English every category is a common noun.
 */
export function labelInSentence(label: string, locale: Locale): string {
  if (locale === "en") return label.toLocaleLowerCase("en");
  return /^[A-Za-z]/.test(label) ? label : label.toLocaleLowerCase("el");
}

/**
 * Which sub-categories the menu shows (round 17, D-07): those that hold something, which catalogue-records.ts's subShown
 * reads from the catalogue. Every one when none is given.
 */
export type SubShown = (category: string, sub: string) => boolean;

const EVERY_SUB: SubShown = () => true;

/** The same list as plain links, for the mobile navigation and the footer: every category, each at its page. */
export function categoryNavLinks(locale: Locale): readonly LinkView[] {
  return navCategories(locale).map(({ label, href }) => ({ label, href }));
}

/**
 * The products panel's columns, as the system lays the categories out (tpl.megaMenu); Φυσικά υλικά, with its terrazzo and
 * surfaces, heads the column of floors where Terrazzo stood (wave 6). A category the taxonomy adds later joins the last column.
 */
const PANEL_COLUMNS: readonly (readonly NavCategoryId[])[] = [
  ["tiles"],
  ["sanitary", "furniture", "mirrors", "enclosures", "accessories"],
  ["taps"],
  ["natural-materials", "parquet", "wall-panels", "kitchens", "wellness", "radiators", "shading"],
];

/**
 * A category's sub-links that have a page and are shown, in the taxonomy's order: the faucet brands and uses have no page
 * yet and are left off, and so is a sub-category that holds nothing (D-07).
 */
function panelLinks(id: NavCategoryId, locale: Locale, shown: SubShown): ProductsPanelGroup["links"] {
  return (taxonomyCategory(id, locale)?.subs ?? [])
    .filter((sub) => shown(id, sub.id))
    .map((sub) => ({ href: subCategoryHref(id, sub.id, locale), label: sub.label }))
    .filter((link) => !isSoon(link.href));
}

/** The panel's columns of the given entries, in the system's layout, each entry once; an entry no column names joins the last. */
export function panelColumnsOf(entries: readonly NavCategory[], locale: Locale, shown: SubShown = EVERY_SUB): readonly (readonly ProductsPanelGroup[])[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const placed = new Set(PANEL_COLUMNS.flat());
  const extra = entries.map((entry) => entry.id).filter((id) => !placed.has(id));
  const columns = PANEL_COLUMNS.map((ids, index) => (index === PANEL_COLUMNS.length - 1 ? [...ids, ...extra] : ids));
  return columns.map((ids) =>
    ids.flatMap((id) => {
      const entry = byId.get(id);
      return entry === undefined ? [] : [{ id, title: { href: entry.href, label: entry.label }, links: panelLinks(id, locale, shown) }];
    }),
  );
}

/** The products panel's columns, without the empty sub-categories when told which are (D-07). */
export function productsPanelColumns(locale: Locale, shown: SubShown = EVERY_SUB): readonly (readonly ProductsPanelGroup[])[] {
  return panelColumnsOf(navCategories(locale), locale, shown);
}

/**
 * Whether a collection a record names has a page of the collection template: every demo collection and every served
 * collection record does (the route serves them all), except those whose page stands elsewhere.
 */
export function hasCollectionPage(slug: string): boolean {
  return COLLECTION_PAGES_ELSEWHERE[slug] === undefined;
}
