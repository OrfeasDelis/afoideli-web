// The addresses of the pages built from the design system's demo dataset: Highline, Backwall and Flow, which stay until
// launch (the owner's word of 2026-11-22), and the pages the demo's own links lead to (the records that replaced its
// collections, round 17, wave 3; the Kronos and Florim brand pages, their records' since wave 8). Moved out of nav.ts, so
// that the site's navigation no longer reads the demo dataset: only the demo adapters and the one module that hands the
// demo to the catalogue (demo-catalogue.ts) import this. Every builder takes the page's language.
import type { Locale } from "@/lib/content/constants";
import { localizeHref } from "@/lib/content/routes";
import { pageHref } from "./nav";

/** A path of the prototype, written in Greek, in the page's language. */
const at = (path: string, locale: Locale): string => localizeHref(path, locale);

/**
 * The demo collections that are content records now (round 13, task D; round 17, wave 3), by their demo id: the record's
 * slug, whose page the demo's own pages link to. The old /collections/<demo id> addresses are redirected there by
 * content/site/redirects.json (round 17, wave 8, CN-25); this map is the demo's, and goes with it.
 */
const DEMO_COLLECTIONS_NOW_RECORDS: Readonly<Record<string, string>> = {
  kore: "kronos-kore",
  giant: "kronos-giant",
  crush: "kronos-crush",
  "pierre-vive": "kronos-pierre-vive",
  sensiterre: "florim-sensiterre",
};

/** The Greek address of a demo collection's record page, or undefined when the demo collection became no record. */
const recordPathOf = (id: string): string | undefined => (Object.hasOwn(DEMO_COLLECTIONS_NOW_RECORDS, id) ? `/collections/${DEMO_COLLECTIONS_NOW_RECORDS[id]}` : undefined);

/**
 * A demo collection's page: the record's that replaced it, or the shared page. No collection's page is built from the demo
 * dataset since round 17, wave 3: Pierre Vive and SensiTerre are their makers' records (kronos-pierre-vive,
 * florim-sensiterre), and so are their decors (content/site/redirects.json sends the old addresses there).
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

/** A demo model's page in the page's language, or the shared page when it has none. */
export function modelHref(id: string, locale: Locale): string {
  const path = Object.hasOwn(MODEL_PATHS, id) ? MODEL_PATHS[id] : undefined;
  return path === undefined ? pageHref("soon", locale) : at(path, locale);
}

/** The demo's brands, whose pages stand at /brands/<id>: their records' since wave 8 (RD-06, CN-07). */
export const BRAND_IDS = ["kronos", "florim"] as const;

/** A demo brand's page (Kronos, Florim), or the shared page for a brand the demo names and the site has no page for. */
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

/** A demo search result's page in the page's language, or undefined when the prototype has none: such a result is left out of the index, never sent to the shared page. */
export function searchHref(name: string, locale: Locale): string | undefined {
  const path = Object.hasOwn(SEARCH_TARGETS, name) ? SEARCH_TARGETS[name] : undefined;
  return path === undefined ? undefined : at(path, locale);
}
