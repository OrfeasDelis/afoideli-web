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
  octoX: "/products/zucchetti-octo-x",
  itaca: "/collections/ceramica-cielo-itaca",
  kitchen: "/kitchens/kover-kitchen-outdoor",
  contact: "/contact",
  enquiry: "/contact#enquiry",
  soon: "/soon",
} as const;

/** The collections that have a page, by their id in the demo dataset (the address is /collections/<id>). */
export const COLLECTION_IDS = ["pierre-vive", "sensiterre", "kore", "giant", "crush"] as const;

export function collectionHref(id: string): string {
  return (COLLECTION_IDS as readonly string[]).includes(id) ? `/collections/${id}` : HREF.soon;
}

/** The models that have a page, by their id in the demo dataset (the address names the product in full). */
const MODEL_PAGES: Readonly<Record<string, string>> = { highline: HREF.highline, backwall: HREF.backwall, flow: HREF.flow };

export function modelHref(id: string): string {
  return MODEL_PAGES[id] ?? HREF.soon;
}

/** The brands that have a page (the address is /brands/<id>). */
export const BRAND_IDS = ["kronos", "florim"] as const;

export function brandHref(id: string): string {
  return (BRAND_IDS as readonly string[]).includes(id) ? `${HREF.brands}/${id}` : HREF.soon;
}

/** The eleven categories, in the system's order; each has a page in the prototype (an empty one where the data has no record). */
export const CATEGORY_IDS = ["tiles", "sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "shading", "kitchens", "parquet"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

const CATEGORY_PAGES: Readonly<Record<string, string>> = Object.fromEntries(CATEGORY_IDS.map((id) => [id, `/categories/${id}`]));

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

export function categoryLabel(id: string): string {
  return category(id).el;
}

/** The eleven categories in the system's order, each with its page (or the shared page). */
export function categoryLinks(): readonly (LinkView & { readonly id: string; readonly inPrototype: boolean })[] {
  return demo.categories.map((entry) => ({
    id: entry.id,
    label: entry.el,
    href: categoryHref(entry.id),
    inPrototype: entry.id in CATEGORY_PAGES,
  }));
}

/** The products panel's columns, as the system lays the categories out (tpl.megaMenu). */
const PANEL_COLUMNS: readonly (readonly string[])[] = [
  ["tiles"],
  ["sanitary", "furniture", "mirrors", "enclosures"],
  ["taps"],
  ["parquet", "kitchens", "wellness", "radiators", "shading"],
];

/** The sub-category whose photograph the panel shows while its link is hovered, as the preview of its own id (Terrazzo). */
const SUB_PREVIEWS: ReadonlySet<string> = new Set(["terrazzo"]);

export function productsPanelColumns(): readonly (readonly ProductsPanelGroup[])[] {
  return PANEL_COLUMNS.map((ids) =>
    ids.map((id) => {
      const entry = category(id);
      return {
        id,
        title: { href: categoryHref(id), label: entry.el },
        links: entry.subs.map((sub) => ({
          href: subCategoryHref(id, sub.id),
          label: cleanLabel(sub.el),
          ...(SUB_PREVIEWS.has(sub.id) ? { previewId: sub.id } : {}),
        })),
      };
    }),
  );
}

/** The prototype page a search result leads to, by the record's name; the shared page for the rest. */
const SEARCH_TARGETS: Readonly<Record<string, string>> = {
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

export function searchHref(name: string): string {
  return SEARCH_TARGETS[name] ?? HREF.soon;
}
