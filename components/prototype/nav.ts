// The clickable prototype's addresses and category navigation (the user's change of plan, DECISIONS.md "Prototype").
// Only the nine requested pages exist; every other link leads to one shared page. lib/content/routes.ts keeps the real
// site's addresses: the prototype's are built here, in Greek only, and are not part of the site's sitemap.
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
  kitchen: "/kitchens/kover-kitchen-outdoor",
  contact: "/contact",
  enquiry: "/contact#enquiry",
  soon: "/soon",
} as const;

/** The categories that have a page in the prototype, by their id in the demo's category list. */
const CATEGORY_PAGES: Readonly<Record<string, string>> = {
  tiles: HREF.tiles,
  sanitary: HREF.sanitary,
  taps: HREF.taps,
};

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
export function subCategoryHref(categoryId: string, subId: string): string {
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

export function productsPanelColumns(): readonly (readonly { readonly title: LinkView; readonly links: readonly LinkView[] }[])[] {
  return PANEL_COLUMNS.map((ids) =>
    ids.map((id) => {
      const entry = category(id);
      return {
        title: { href: categoryHref(id), label: entry.el },
        links: entry.subs.map((sub) => ({ href: subCategoryHref(id, sub.id), label: cleanLabel(sub.el) })),
      };
    }),
  );
}

/** The prototype page a search result leads to, by the record's name; the shared page for the rest. */
const SEARCH_TARGETS: Readonly<Record<string, string>> = {
  "Pierre Vive": HREF.pierreVive,
  "Dave Cabinet Highline": HREF.highline,
  Flow: HREF.flow,
  "Kover Kitchen Outdoor": HREF.kitchen,
};

export function searchHref(name: string): string {
  return SEARCH_TARGETS[name] ?? HREF.soon;
}
