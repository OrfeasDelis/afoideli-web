// The addresses of the demonstration pages built from the original design package's demo dataset: the products
// Highline, Backwall and Flow, in the review stage only and to be removed at launch, by the owner's decision; do not
// extend. Also the pages the demonstration's own links lead to: the records that stand for its collections, and the
// Kronos and Florim brand pages. Only the demo modules (demo-catalogue.ts, demo-product-view.ts, shown-links.ts) and
// the demo's cards in search-results.ts import this, so the site's navigation (nav.ts) never reads the demo dataset.
// Every builder takes the page's language.
import type { Locale } from "@/lib/content/constants";
import { localizeHref } from "@/lib/content/routes";
import { pageHref } from "./nav";

/** A path of the site, written in Greek, in the page's language. */
const at = (path: string, locale: Locale): string => localizeHref(path, locale);

/**
 * The demo collections that content records stand for, by their demo id: the record's slug, whose page the
 * demonstration's own pages link to. The /collections/<demo id> addresses are redirected there by
 * content/site/redirects.json; this map belongs to the demonstration, and goes with it.
 */
const DEMO_COLLECTIONS_NOW_RECORDS: Readonly<Record<string, string>> = {
  kore: "kronos-kore",
  giant: "kronos-giant",
  crush: "kronos-crush",
  "pierre-vive": "kronos-pierre-vive",
  sensiterre: "florim-sensiterre",
};

/** The Greek address of a demo collection's record page, or undefined when no record stands for it. */
const recordPathOf = (id: string): string | undefined => (Object.hasOwn(DEMO_COLLECTIONS_NOW_RECORDS, id) ? `/collections/${DEMO_COLLECTIONS_NOW_RECORDS[id]}` : undefined);

/**
 * A demo collection's page: the page of the record that stands for it, or /soon. No collection page is built from the
 * demo dataset: Pierre Vive and SensiTerre are their makers' records (kronos-pierre-vive, florim-sensiterre), and so
 * are their decors (content/site/redirects.json leads the demo's addresses there).
 */
export function collectionHref(id: string, locale: Locale): string {
  const record = recordPathOf(id);
  return record === undefined ? pageHref("soon", locale) : at(record, locale);
}

/** The demo models with a page, at their Greek address (the address names the product in full). */
const MODEL_PATHS: Readonly<Record<string, string>> = {
  highline: "/products/dave-cabinet-highline",
  backwall: "/products/dave-cabinet-backwall",
  flow: "/products/flow",
};

/** A demo model's page in the page's language, or /soon when it has none. */
export function modelHref(id: string, locale: Locale): string {
  const path = Object.hasOwn(MODEL_PATHS, id) ? MODEL_PATHS[id] : undefined;
  return path === undefined ? pageHref("soon", locale) : at(path, locale);
}

/** The demo's brands that have a page, /brands/<id>, built from their brand records. */
export const BRAND_IDS = ["kronos", "florim"] as const;

/** A demo brand's page (Kronos, Florim), or /soon for a brand the demo names and the site has no page for. */
export function brandHref(id: string, locale: Locale): string {
  return (BRAND_IDS as readonly string[]).includes(id) ? at(`/brands/${id}`, locale) : pageHref("soon", locale);
}

/** The page a demo search result leads to, by the entry's name: its Greek address. */
const SEARCH_TARGETS: Readonly<Record<string, string>> = {
  Kore: recordPathOf("kore") ?? "/soon",
  Giant: recordPathOf("giant") ?? "/soon",
  Crush: recordPathOf("crush") ?? "/soon",
  "Dave Cabinet Highline": "/products/dave-cabinet-highline",
  "Dave Cabinet Backwall": "/products/dave-cabinet-backwall",
  Flow: "/products/flow",
  Kronos: "/brands/kronos",
  Florim: "/brands/florim",
};

/** A demo search result's page in the page's language, or undefined when the site has none: such a result is left out of the index, never sent to /soon. */
export function searchHref(name: string, locale: Locale): string | undefined {
  const path = Object.hasOwn(SEARCH_TARGETS, name) ? SEARCH_TARGETS[name] : undefined;
  return path === undefined ? undefined : at(path, locale);
}
