// The addresses of the pages built from the design system's demo dataset (round 17, D-03: Pierre Vive, SensiTerre, the
// Kronos and Florim brand pages, Highline, Backwall, Flow and the six Pierre Vive decors stay until their makers' records
// replace them at the same addresses). Moved out of nav.ts, so that the site's navigation no longer reads the demo dataset:
// only the demo adapters and the one module that hands the demo to the catalogue (demo-catalogue.ts) import this. Every
// builder takes the page's language.
import { demo } from "@/components/ds-preview/demo/data";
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
 * The collections whose page is built from the demo dataset, by their id there (the address is /collections/<id>). None
 * since round 17, wave 3: Pierre Vive and SensiTerre are their makers' records (kronos-pierre-vive, florim-sensiterre;
 * DEMO_COLLECTIONS_NOW_RECORDS above names them, and redirects.json sends the old addresses there), and so the six Pierre Vive decor pages, which this
 * list gave, are gone too (content/site/redirects.json sends their addresses to the records' decor products).
 */
export const COLLECTION_IDS: readonly string[] = [];

/** A demo collection's page: its own, the record's that replaced it, or the shared page. */
export function collectionHref(id: string, locale: Locale): string {
  const record = recordPathOf(id);
  if (record !== undefined) return at(record, locale);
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

/** The demo models with a page, at their Greek address (the address names the product in full). */
const MODEL_PATHS: Readonly<Record<string, string>> = {
  highline: "/products/dave-cabinet-highline",
  backwall: "/products/dave-cabinet-backwall",
  flow: "/products/flow",
  ...Object.fromEntries(DECOR_PAGES.map((page) => [page.id, `/products/${page.slug}`])),
};

/** A demo model's or decor's page in the page's language, or the shared page when it has none. */
export function modelHref(id: string, locale: Locale): string {
  const path = Object.hasOwn(MODEL_PATHS, id) ? MODEL_PATHS[id] : undefined;
  return path === undefined ? pageHref("soon", locale) : at(path, locale);
}

/** The brands whose page is built from the demo dataset (the address is /brands/<id>). */
export const BRAND_IDS = ["kronos", "florim"] as const;

/** A demo brand's page (Kronos, Florim), or the shared page for a brand the demo has no page for. */
export function brandHref(id: string, locale: Locale): string {
  return (BRAND_IDS as readonly string[]).includes(id) ? at(`/brands/${id}`, locale) : pageHref("soon", locale);
}

/** The page a demo search result leads to, by the entry's name: its Greek address. */
const SEARCH_TARGETS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(DECOR_PAGES.map((page) => [page.searchName, `/products/${page.slug}`])),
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
