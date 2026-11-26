// The results page's matches: every entry of the search document that a query finds, matched on the server as the
// header's and the menu's fields match in the browser (lib/search/match.ts, over the same document, site-search.ts), so
// the page and the picks always agree, and the page works without scripts. Each match is drawn as the listings draw it:
// a brand as a cell of the brand directory, a collection as its collection card, a product as its model card, each
// leading to the page the match names. A match no listing draws, should there be one, still gets a model card of its
// name and line, so no match is ever left off. The prepared document is kept per language, as the document is.
//
// The seam for a search on the server, which the owner wants once the catalogue passes about 100 collections: this
// function already answers a query on the server from the one document; a route that answers the fields' queries
// would call findAll here and send the first picks with the count, and the fields would ask it instead of loading the
// document.
import { createElement, type ReactElement } from "react";
import { ModelCard } from "@/components/ui/ModelCard";
import type { DirectoryBrand } from "@/components/templates/brand/BrandDirectory";
import { brandLogos } from "@/lib/brand-logos";
import { listProducts } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import type { SearchDocument, SearchEntry } from "@/lib/search/document";
import { findAll, prepareSearch, type PreparedSearch } from "@/lib/search/match";
import { brandCategoryLine, brandPageHref, linkedBrands } from "./brands";
import { allCollections, recordProductCard } from "./catalogue-records";
import { demoModels } from "./demo-catalogue";
import { modelHref } from "./demo-addresses";
import { categoryIds, collectionPageHref } from "./nav";
import { siteSearchDocument } from "./site-search";

/** The longest query the page reads: more is cut, so that no address makes the server match without end. */
export const MAX_QUERY_LENGTH = 100;

/** The matches of a query, by kind, each drawn as the listings draw it. */
export interface SearchResults {
  readonly locale: Locale;
  /** The query as the page reads it: trimmed, at most MAX_QUERY_LENGTH characters. */
  readonly query: string;
  readonly total: number;
  readonly brands: readonly DirectoryBrand[];
  /** The collection cards; `eager` loads the first photographs at once. */
  readonly collections: readonly ((eager: boolean) => ReactElement)[];
  readonly products: readonly ReactElement[];
}

/** The page's query from the address's q: its first value, trimmed and cut to MAX_QUERY_LENGTH; "" without one. */
export function readQuery(value: string | readonly string[] | undefined): string {
  const first = typeof value === "string" ? value : (value?.[0] ?? "");
  return Array.from(first.trim()).slice(0, MAX_QUERY_LENGTH).join("").trim();
}

const prepared = new WeakMap<SearchDocument, PreparedSearch>();

function preparedOf(document: SearchDocument): PreparedSearch {
  const known = prepared.get(document);
  if (known !== undefined) return known;
  const made = prepareSearch(document);
  prepared.set(document, made);
  return made;
}

/** A match no listing draws: a model card of its name and line, leading to its page. */
function fallbackCard(entry: SearchEntry): ReactElement {
  return createElement(ModelCard, { key: entry.href, id: entry.href, brand: "", name: entry.name, href: entry.href, type: entry.meta, image: null, imageMode: "isolated" });
}

/** The brand directory's cells by the page they lead to. */
async function brandCells(locale: Locale): Promise<ReadonlyMap<string, DirectoryBrand>> {
  const logos = brandLogos();
  const cells = (await linkedBrands()).flatMap((brand): [string, DirectoryBrand][] => {
    const href = brandPageHref(brand, locale);
    if (href === undefined) return [];
    return [[href, { id: brand.id, name: brand.name, line: brandCategoryLine(brand, locale), href, ...(logos[brand.id] === undefined ? {} : { logo: logos[brand.id] }) }]];
  });
  return new Map(cells);
}

/** The collection cards by the page they lead to. */
async function collectionCards(locale: Locale): Promise<ReadonlyMap<string, (eager: boolean) => ReactElement>> {
  const listed = await allCollections(locale);
  return new Map(listed.flatMap(({ view, card }) => [[collectionPageHref(view.slug, locale), card] as const, [view.href, card] as const]));
}

/** The model cards by the page they lead to: the records', and the demo's models in the review stage. */
async function productCards(locale: Locale): Promise<ReadonlyMap<string, (href: string) => ReactElement>> {
  const records = (await listProducts(locale, { finishes: true })).items.map((card) => [card.href, (href: string) => recordProductCard(card, locale, href)] as const);
  const demo = categoryIds().flatMap((category) => demoModels(category, locale).map((model) => [modelHref(model.id, locale), () => model.card] as const));
  return new Map([...records, ...demo]);
}

/** Every match of the query in the page's language, drawn as the listings draw it. */
export async function searchResults(locale: Locale, rawQuery: string): Promise<SearchResults> {
  const query = readQuery(rawQuery);
  const document = await siteSearchDocument(locale);
  const matches = findAll(preparedOf(document), query);
  const [brands, collections, products] = await Promise.all([brandCells(locale), collectionCards(locale), productCards(locale)]);
  const of = (kind: SearchEntry["kind"]): readonly SearchEntry[] => matches.filter((entry) => entry.kind === kind);
  return {
    locale,
    query,
    total: matches.length,
    brands: of("brand").map((entry) => brands.get(entry.href) ?? { id: entry.href, name: entry.name, line: "", href: entry.href }),
    collections: of("collection").map((entry) => collections.get(entry.href) ?? (() => fallbackCard(entry))),
    products: of("product").map((entry) => products.get(entry.href)?.(entry.href) ?? fallbackCard(entry)),
  };
}
