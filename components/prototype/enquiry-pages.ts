// The site's pages as an enquiry names them (finding 2 of the security review): the page a request came from and each
// item it attaches are looked up here, on the server, and the email writes only what content gives them, the record's
// own words in Greek (lib/mail/item-label.ts) and the address the site builds for it (lib/content/routes.ts). Words a
// request carries are never written. A path is one of:
//   - a record's page, /brands|collections|products|showrooms/<slug>, in either language, of a record the stage serves;
//   - a configurator's selection, the page of the collection it stands on with its query (Itaca, Octo X): the selection is
//     read again from the configurator's own data, as the page reads it, and named as its summary names it;
//   - a page the site serves without a record (Home, the indexes, Contact), with no words.
// Anything else names nothing: the action then refuses the request (lib/mail/enquiry.ts). Each page also says what it is
// whatever its language, by its Greek address, so the email lists a page once (follow-up 2 of the security re-check).
// Loaded by the action only.
import { getBrand, getCollection, getProduct, getShowroom } from "@/lib/content";
import { LOCALES, SERVED_PAGE_KEYS, type Locale, type RoutedType } from "@/lib/content/constants";
import { pagePath, pathFor } from "@/lib/content/routes";
import type { SitePage } from "@/lib/mail/enquiry";
import { productLabel, recordLabel } from "@/lib/mail/item-label";
import { isItemPath, isSitePath } from "@/lib/mail/rules";
import { ITACA_KEYS, itacaSummary, resolveItaca } from "./configurator/itaca";
import { itacaData } from "./configurator/itaca-data";
import { OCTO_KEYS, octoSummary, resolveOcto } from "./configurator/octo-x";
import { octoXData } from "./configurator/octo-x-data";
import type { Query } from "./configurator/query";
import type { ConfiguratorText, SummaryView } from "./configurator/types";
import { siteTranslator } from "./messages";

const TYPES: Readonly<Record<string, RoutedType>> = { brands: "brand", collections: "collection", products: "product", showrooms: "showroom" };
const RECORD_PATH = /^\/(?:(en)\/)?(brands|collections|products|showrooms)\/([a-z0-9-]+)(?:\?(.+))?$/u;

/** The collections a configurator stands on, by slug: the keys of its query and its summary, in Greek, of a query. */
const CONFIGURATORS: Readonly<Record<string, { readonly keys: readonly string[]; readonly summary: (query: Query, text: ConfiguratorText, path: string) => SummaryView }>> = {
  "ceramica-cielo-itaca": { keys: ITACA_KEYS, summary: (query, text, path) => itacaSummary(itacaData("el"), resolveItaca(itacaData("el"), query), text, path) },
  "zucchetti-octo-x": { keys: OCTO_KEYS, summary: (query, text, path) => octoSummary(octoXData("el"), resolveOcto(octoXData("el"), query), text, path) },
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

/** A configurator's selection, named and addressed as its summary names it; null for a query the configurator does not read. */
function selection(slug: string, query: string, locale: Locale): SitePage | null {
  const configurator = CONFIGURATORS[slug];
  if (configurator === undefined) return null;
  const params = new URLSearchParams(query);
  const keys = [...params.keys()];
  if (keys.some((key) => !configurator.keys.includes(key)) || new Set(keys).size !== keys.length) return null;
  try {
    const at = (lang: Locale): SummaryView => configurator.summary(Object.fromEntries(params), greekText(), pathFor("collection", slug, lang));
    const summary = at(locale);
    return { href: summary.save.href, key: locale === "el" ? summary.save.href : at("el").save.href, label: summary.enquiry.label };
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
