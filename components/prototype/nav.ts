// The clickable prototype's addresses and category navigation (the user's change of plan, DECISIONS.md "Prototype").
// Only the nine requested pages exist; every other link leads to one shared page. lib/content/routes.ts keeps the real
// site's addresses: the prototype's are built here, in Greek only, and are not part of the site's sitemap.
import type { ProductsPanelGroup } from "@/components/ds/SiteHeader";
import { demo } from "@/components/ds-preview/demo/data";
import type { LinkView } from "@/components/ds/types";

export const HREF = {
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

/** A showroom's own page, by its id (the record's slug): /showrooms/peristeri. */
export function showroomHref(id: string): string {
  return `${HREF.showrooms}/${id}`;
}

/** The collections whose page is built from the demo dataset, by their id there (the address is /collections/<id>). */
export const COLLECTION_IDS = ["pierre-vive", "sensiterre"] as const;

/**
 * The demo collections that are now content records made by the digest step (round 13, task D), by their demo id: the
 * record's slug. Their one page is the record's; the old address leads there.
 */
export const DEMO_COLLECTIONS_NOW_RECORDS: Readonly<Record<string, string>> = { kore: "kronos-kore", giant: "kronos-giant", crush: "kronos-crush" };

/** A demo collection's page: its own, the record's that replaced it, or the shared page. */
export function collectionHref(id: string): string {
  const record = DEMO_COLLECTIONS_NOW_RECORDS[id];
  if (record !== undefined) return `/collections/${record}`;
  return (COLLECTION_IDS as readonly string[]).includes(id) ? `/collections/${id}` : HREF.soon;
}

/** A decor's page (round 11): the address names the collection and the decor, as the dataset's id writes it after its collection's prefix (pv-trace-mix). */
export interface DecorPage {
  readonly id: string;
  /** The product address's last segment: `pierre-vive-trace-mix`. */
  readonly slug: string;
  readonly href: string;
  /** The title the search lists it under: the collection's name, then the decor's. */
  readonly searchName: string;
}

/** The decors of the collections that have a page, each with a thin product page of its own. */
export const DECOR_PAGES: readonly DecorPage[] = demo.collections
  .filter((collection) => (COLLECTION_IDS as readonly string[]).includes(collection.id))
  .flatMap((collection) =>
    (collection.decors ?? []).map((decor) => {
      const slug = `${collection.id}-${decor.id.replace(/^[a-z]+-/, "")}`;
      return { id: decor.id, slug, href: `/products/${slug}`, searchName: `${collection.name} ${decor.name}` };
    }),
  );

/** The decor a product address (its last segment) names, or undefined. */
export function decorPage(slug: string): DecorPage | undefined {
  return DECOR_PAGES.find((page) => page.slug === slug);
}

/** The models that have a page, by their id in the demo dataset (the address names the product in full), and the decors. */
const MODEL_PAGES: Readonly<Record<string, string>> = {
  highline: HREF.highline,
  backwall: HREF.backwall,
  flow: HREF.flow,
  ...Object.fromEntries(DECOR_PAGES.map((page) => [page.id, page.href])),
};

export function modelHref(id: string): string {
  return MODEL_PAGES[id] ?? HREF.soon;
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
 * reference for the faucets page is Octo X's collection page); its configurator's product page, HREF.octoX, is served as
 * before.
 */
export const COLLECTION_PAGES_ELSEWHERE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(DEMO_COLLECTIONS_NOW_RECORDS).map(([id, slug]) => [id, `/collections/${slug}`]),
);

/** A collection's page: /collections/<slug>, or the page that stands for it. */
export function collectionPageHref(slug: string): string {
  return COLLECTION_PAGES_ELSEWHERE[slug] ?? `/collections/${slug}`;
}

/** The record collections whose products are kitchen compositions: they have no page of their own, the collection page shows them. */
const COMPOSITION_COLLECTION_IDS: readonly string[] = ["scavolini-poetica"];

export function isCompositionCollection(slug: string): boolean {
  return COMPOSITION_COLLECTION_IDS.includes(slug);
}

/** A composition's place on its collection page: its photograph carries the composition's slug as its id. */
export function compositionHref(slug: string): string {
  return `${HREF.poetica}#${slug}`;
}

export function brandHref(id: string): string {
  return (BRAND_IDS as readonly string[]).includes(id) || (RECORD_BRAND_IDS as readonly string[]).includes(id) ? `${HREF.brands}/${id}` : HREF.soon;
}

/**
 * The eleven categories, in the system's order, then Αξεσουάρ, the family the owner added (round 17); each has a page in the
 * prototype (its records, or an empty one where the data has none).
 */
export const CATEGORY_IDS = ["tiles", "sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "shading", "kitchens", "parquet", "accessories"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

const CATEGORY_PAGES: Readonly<Record<string, string>> = Object.fromEntries(CATEGORY_IDS.map((id) => [id, `/categories/${id}`]));

/**
 * The categories as the menu, the mobile navigation, the footer and Home list them, in Home's order: the eleven with a page,
 * and Terrazzo, the tile look the business carries as a category of its own (Euval), at its look's page; then Αξεσουάρ
 * (round 17), last, so that the entries before it keep their places.
 */
export const NAV_CATEGORY_IDS = ["tiles", "terrazzo", "sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "kitchens", "parquet", "shading", "accessories"] as const;
export type NavCategoryId = (typeof NAV_CATEGORY_IDS)[number];

/** The four spaces the catalogue can also be browsed by (spaces.ts holds their labels and categories); the id is the slug. */
export const SPACE_IDS = ["bathroom", "kitchen", "floors-walls", "outdoor"] as const;
export type SpaceId = (typeof SPACE_IDS)[number];

export function spaceHref(id: SpaceId): string {
  return `/spaces/${id}`;
}

/** The sanitary ware sub-categories that have a page (Λεκάνες – Μπιντέ, Νιπτήρες, Μπανιέρες). */
export const SANITARY_SUBS = ["wc", "washbasins", "baths"] as const;
export type SanitarySub = (typeof SANITARY_SUBS)[number];

export function sanitarySubHref(sub: SanitarySub): string {
  return `${HREF.sanitary}/${sub}`;
}

/** A category's page, or the shared page when the prototype has none. */
export function categoryHref(id: string): string {
  return CATEGORY_PAGES[id] ?? HREF.soon;
}

/** A sub-category's page, or the shared page when the prototype has none. */
export function tileSubHref(subId: string): string {
  return `${HREF.tiles}/${subId}`;
}

export function subCategoryHref(categoryId: string, subId: string): string {
  if (categoryId === "tiles") return tileSubHref(subId);
  return categoryId === "sanitary" && (SANITARY_SUBS as readonly string[]).includes(subId)
    ? sanitarySubHref(subId as SanitarySub)
    : HREF.soon;
}

/** The one category list: id, label and address, pure and synchronous (Home adds the photographs and brands to it). */
export function navCategories(): readonly (LinkView & { readonly id: NavCategoryId })[] {
  return NAV_CATEGORY_IDS.map((id) =>
    id === "terrazzo" ? { id, label: "Terrazzo", href: tileSubHref("terrazzo") } : { id, label: categoryLabel(id), href: categoryHref(id) },
  );
}

/** A category's label in running text after «για»: lower case, except a name that starts in Latin letters (Terrazzo, Wellness). */
export function labelInSentence(label: string): string {
  return /^[A-Za-z]/.test(label) ? label : label.toLocaleLowerCase("el");
}

/** The same list as plain links, for the mobile navigation and the footer. */
export function categoryNavLinks(): readonly LinkView[] {
  return navCategories().map(({ label, href }) => ({ label, href }));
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
 * The labels of the categories the owner added after the design system's eleven, which its demo dataset lacks: as
 * content/taxonomy/categories.json writes them (round 17).
 */
const OWNER_CATEGORY_LABELS: Readonly<Record<string, string>> = { accessories: "Αξεσουάρ" };

export function categoryLabel(id: string): string {
  return OWNER_CATEGORY_LABELS[id] ?? category(id).el;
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
function panelLinks(id: NavCategoryId): ProductsPanelGroup["links"] {
  const subs = demo.categories.find((candidate) => candidate.id === id)?.subs ?? [];
  return subs
    .map((sub) => ({ href: subCategoryHref(id, sub.id), label: cleanLabel(sub.el), ...(SUB_PREVIEWS.has(sub.id) ? { previewId: sub.id } : {}) }))
    .filter((link) => link.href !== HREF.soon);
}

export function productsPanelColumns(): readonly (readonly ProductsPanelGroup[])[] {
  const entries = new Map(navCategories().map((entry) => [entry.id, entry]));
  return PANEL_COLUMNS.map((ids) =>
    ids.map((id) => {
      const entry = entries.get(id);
      if (entry === undefined) throw new Error(`The category list has no ${id}`);
      return { id, title: { href: entry.href, label: entry.label }, links: panelLinks(id) };
    }),
  );
}

/** The prototype page a search result leads to, by the record's name. */
const SEARCH_TARGETS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(DECOR_PAGES.map((page) => [page.searchName, page.href])),
  "Pierre Vive": HREF.pierreVive,
  SensiTerre: collectionHref("sensiterre"),
  Kore: collectionHref("kore"),
  Giant: collectionHref("giant"),
  Crush: collectionHref("crush"),
  "Dave Cabinet Highline": HREF.highline,
  "Dave Cabinet Backwall": HREF.backwall,
  Flow: HREF.flow,
  "Kover Kitchen Outdoor": HREF.kitchen,
  Kronos: brandHref("kronos"),
  Florim: brandHref("florim"),
};

/** A search result's page, or undefined when the prototype has none: such a result is left out of the index, never sent to the shared page. */
export function searchHref(name: string): string | undefined {
  return SEARCH_TARGETS[name];
}

/**
 * Whether a collection a record names has a page of the collection template: every demo collection and every served
 * collection record does (the route serves them all), except those whose page stands elsewhere.
 */
export function hasCollectionPage(slug: string): boolean {
  return COLLECTION_PAGES_ELSEWHERE[slug] === undefined;
}
