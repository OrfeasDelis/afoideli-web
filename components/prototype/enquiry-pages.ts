// The site's pages as an enquiry names them (finding 2 of the security review): the page a request came from and each
// item it attaches are looked up here, on the server, and the email writes only what content gives them, the record's
// own words in Greek (lib/mail/item-label.ts) and the address the site builds for it (lib/content/routes.ts). Words a
// request carries are never written. A path is one of:
//   - a record's page, /brands|collections|products|showrooms/<slug>, in either language, of a record the stage serves;
//   - a configurator's selection, the page of the collection it stands on with its query (Itaca, Octo X): the selection is
//     read again from the configurator's own data, exactly (exactItaca, exactOcto: a value the data does not hold, a key
//     left out or one that does not apply names nothing, where the page would show its defaults; follow-up 3 of the
//     security re-check), and named as its summary names it;
//   - a tile selection, the collection's page with the colour and surface its range band saved (tile-selection.ts), named
//     from the record's range data, read exactly;
//   - a page the site serves without a record (Home, the indexes, Contact), with no words.
// Anything else names nothing: the action then refuses the request (lib/mail/enquiry.ts). Each page also says what it is
// whatever its language, by its Greek address, so the email lists a page once (follow-up 2 of the security re-check).
// Loaded by the action only.
import { getBrand, getCollection, getProduct, getShowroom } from "@/lib/content";
import { LOCALES, SERVED_PAGE_KEYS, type Locale, type RoutedType } from "@/lib/content/constants";
import { pagePath, pathFor } from "@/lib/content/routes";
import type { SitePage } from "@/lib/mail/enquiry";
import { selectionHref } from "@/components/ds/RangeExplorer/selection";
import { productLabel, recordLabel } from "@/lib/mail/item-label";
import { isItemPath, isSitePath } from "@/lib/mail/rules";
import { exactItaca, ITACA_KEYS, itacaSummary } from "./configurator/itaca";
import { ITACA_COLLECTION, itacaData } from "./configurator/itaca-data";
import { exactOcto, OCTO_KEYS, octoSummary } from "./configurator/octo-x";
import { OCTO_X_COLLECTION, octoXData } from "./configurator/octo-x-data";
import type { Query } from "./configurator/query";
import type { ConfiguratorText, SummaryView } from "./configurator/types";
import { siteTranslator } from "./messages";
import { exactTileSelection } from "./tile-selection";

const TYPES: Readonly<Record<string, RoutedType>> = { brands: "brand", collections: "collection", products: "product", showrooms: "showroom" };
const RECORD_PATH = /^\/(?:(en)\/)?(brands|collections|products|showrooms)\/([a-z0-9-]+)(?:\?(.+))?$/u;

/** A summary in Greek of the selection a query names exactly, at a path; null when the query names no selection. */
type Summarize = (query: Query, text: ConfiguratorText, path: string) => SummaryView | null;

/**
 * The collections a configurator stands on, by slug (as each configurator's data names it, round 17, wave 8, CN-11): the
 * keys of its query and the summary of a query it reads exactly.
 */
const CONFIGURATORS: Readonly<Record<string, { readonly keys: readonly string[]; readonly summary: Summarize }>> = {
  [ITACA_COLLECTION]: {
    keys: ITACA_KEYS,
    summary: (query, text, path) => {
      const resolved = exactItaca(itacaData("el"), query);
      return resolved === null ? null : itacaSummary(itacaData("el"), resolved, text, path);
    },
  },
  [OCTO_X_COLLECTION]: {
    keys: OCTO_KEYS,
    summary: (query, text, path) => {
      const resolved = exactOcto(octoXData("el"), query);
      return resolved === null ? null : octoSummary(octoXData("el"), resolved, text, path);
    },
  },
};

/** The configurators' words in Greek, the email's language. */
function greekText(): ConfiguratorText {
  return { t: siteTranslator("el", "site.configurator"), onRequest: siteTranslator("el", "ds")("onRequest") };
}

/** A record's words in Greek, or null for a record the stage does not serve. */
async function recordWords(type: RoutedType, slug: string): Promise<string | null> {
  switch (type) {
    case "brand": {
      const brand = await getBrand("el", slug);
      return brand === null ? null : recordLabel({ name: brand.name });
    }
    case "collection": {
      const collection = await getCollection("el", slug);
      return collection === null ? null : recordLabel({ name: collection.name, brand: collection.brand.name });
    }
    case "product": {
      const product = await getProduct("el", slug);
      return product === null ? null : productLabel({ name: product.name, brand: product.brand.name, collection: product.collection?.name ?? null });
    }
    case "showroom":
      return (await getShowroom("el", slug))?.name ?? null;
  }
}

/**
 * A tile selection saved from the collection's range band, named from the record's own range data, read exactly
 * (tile-selection.ts): the collection, the colour and the surface, the size, thickness and code where the choice names
 * one, and the record's word for a question where it leaves the colour unknown.
 */
async function tileSelection(slug: string, params: URLSearchParams, locale: Locale): Promise<SitePage | null> {
  const keys = [...params.keys()];
  if (new Set(keys).size !== keys.length) return null;
  const view = await getCollection("el", slug);
  const choice = view === null ? null : exactTileSelection(view, Object.fromEntries(params));
  if (view === null || choice === null) return null;
  const { colour, surface, detail, question } = choice;
  const words = [recordLabel({ name: view.name, brand: view.brand.name }), colour.name, surface.name, ...detail, ...(question ? [greekText().onRequest] : [])];
  return { href: selectionHref(pathFor("collection", slug, locale), colour.id, surface.id), key: selectionHref(pathFor("collection", slug, "el"), colour.id, surface.id), label: words.join(" · ") };
}

/** A configurator's or a tile range's selection, named and addressed from its data; null for a query neither reads exactly. */
async function selection(slug: string, query: string, locale: Locale): Promise<SitePage | null> {
  const configurator = CONFIGURATORS[slug];
  const params = new URLSearchParams(query);
  if (configurator === undefined) return tileSelection(slug, params, locale);
  const keys = [...params.keys()];
  if (keys.some((key) => !configurator.keys.includes(key)) || new Set(keys).size !== keys.length) return null;
  try {
    const at = (lang: Locale): SummaryView | null => configurator.summary(Object.fromEntries(params), greekText(), pathFor("collection", slug, lang));
    const summary = at(locale);
    const greek = locale === "el" ? summary : at("el");
    return summary === null || greek === null ? null : { href: summary.save.href, key: greek.save.href, label: summary.enquiry.label };
  } catch {
    return null;
  }
}

/** A page of the site that has no record of its own (Home, the indexes, Contact), in either language. */
function servedPage(path: string): SitePage | null {
  const found = SERVED_PAGE_KEYS.find((key) => LOCALES.some((locale) => pagePath(key, locale) === path));
  return found === undefined ? null : { href: path, key: pagePath(found, "el"), label: null };
}

/** The page a path names, as content serves it, with its record's words; null when it names nothing the site serves. */
export async function sitePage(path: string): Promise<SitePage | null> {
  if (!isSitePath(path) && !isItemPath(path)) return null;
  const match = RECORD_PATH.exec(path);
  if (match === null) return servedPage(path);
  const [, english, segment = "", slug = "", query] = match;
  const type = TYPES[segment];
  if (type === undefined) return null;
  const locale: Locale = english === undefined ? "el" : "en";
  const words = await recordWords(type, slug);
  if (words === null) return null;
  if (query !== undefined) return type === "collection" ? selection(slug, query, locale) : null;
  return { href: pathFor(type, slug, locale), key: pathFor(type, slug, "el"), label: words };
}
