// The listings that show products beside their collections (Μπαταρίες, Είδη υγιεινής and its sub-categories, Έπιπλα μπάνιου),
// read from the records (round 17, R-11): the category's collections first, each leading to its page, then every product
// record of the category as a card, grouped by what its type line names it (a tap's use, as the fittings layout groups
// them; a sanitary product's kind), with filters only for the values the listed records hold. The demo's models join in the
// review stage (catalogue-records.ts). A washbasin of Itaca leads to Itaca's configurator with that washbasin chosen. A
// category without a listing of its own lists the products that belong to no collection the same way (LooseProducts,
// round 17, wave 8, BR-06), since no collection page lists them.
import type { ReactElement } from "react";
import { FilterBar, type FilterItem } from "@/components/ds/FilterBar";
// The fittings layout's rule, under a name of this module's: a tap's use, read from its type line.
import { useGroupOf as tapUseOf, type UseGroupId } from "@/components/floor-bath/collection/fittings/model";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { unitOf } from "@/components/site/i18n";
import type { Locale } from "@/lib/content/constants";
import { categoryCollections, categoryProducts, type ListedProduct } from "./catalogue-records";
import { countLabel } from "./count-label";
import { facetsFrom, textOption, valuesFrom, type ItemOptions } from "./listing-facets";
import { siteTranslator } from "./messages";
import { pageHref } from "./nav";
import { SANITARY_KINDS, sanitaryKindOf } from "./sanitary-kinds";

/** The order of the taps' groups: the fittings layout's uses (components/floor-bath/collection/fittings/model.ts). */
const USE_ORDER: readonly UseGroupId[] = ["basin", "bidet", "shower", "bath", "kitchen", "other"];

/** A product's group: its id (also its section's id), its title in the page's language and its place in the listing's order. */
interface Group {
  readonly id: string;
  readonly title: string;
  readonly rank: number;
}

/** How a listing groups its products, by category; a category with none shows one grid. */
function grouping(category: string, locale: Locale): ((product: ListedProduct) => Group) | null {
  if (category === "taps") {
    const uses = siteTranslator(locale, "site.collection");
    return (product) => {
      const use = tapUseOf(product.type);
      return { id: `taps-group-${use}`, title: uses(`uses.${use}`), rank: USE_ORDER.indexOf(use) };
    };
  }
  if (category === "sanitary") {
    const groups = siteTranslator(locale, "site.listing");
    return (product) => {
      const kind = sanitaryKindOf(product.type);
      return { id: `sanitary-group-${kind}`, title: groups(`groups.${kind}`), rank: SANITARY_KINDS.indexOf(kind) };
    };
  }
  return null;
}

/**
 * Where a washbasin of Itaca's leads: Itaca's configurator with that washbasin chosen (its type, cabinet and width), as the
 * configurator's data names them (prototype-data/itaca.json); every other product leads to its page.
 */
const CONFIGURATOR_QUERY: Readonly<Record<string, string>> = {
  "ceramica-cielo-itaca-oval-washbasin": "t=on-top",
  "ceramica-cielo-itaca-pedestal-washbasin": "t=pedestal",
  "ceramica-cielo-itaca-round-freestanding-washbasin": "t=round",
  "ceramica-cielo-itaca-washbasin-floor-cabinet-90": "t=cabinet&c=floor&w=90",
  "ceramica-cielo-itaca-washbasin-suspended-cabinet-90": "t=cabinet&c=suspended&w=90",
  "ceramica-cielo-itaca-washbasin-floor-cabinet-128": "t=cabinet&c=floor&w=128",
  "ceramica-cielo-itaca-washbasin-suspended-cabinet-128": "t=cabinet&c=suspended&w=128",
  "ceramica-cielo-itaca-washbasin-central-floor-cabinet": "t=cabinet&c=central",
  "ceramica-cielo-itaca-washbasin-symmetrical-cabinet": "t=cabinet&c=symmetrical",
};

function cardOf(product: ListedProduct, locale: Locale): ReactElement {
  const query = Object.hasOwn(CONFIGURATOR_QUERY, product.id) ? CONFIGURATOR_QUERY[product.id] : undefined;
  return query === undefined ? product.card() : product.card(`${pageHref("itaca", locale)}?${query}#configurator`);
}

/** What a product holds for each facet: its brand, its group, its collection and the finishes its record documents. */
function optionsOf(product: ListedProduct, group: Group | null): ItemOptions {
  return {
    brand: [{ id: product.brand.slug, label: product.brand.name }],
    function: group === null ? [] : [{ id: group.id, label: group.title }],
    collection: product.collection === null ? [] : [{ id: product.collection.slug, label: product.collection.name }],
    finish: product.finishes.map(textOption),
  };
}

interface ProductListingProps {
  /** The category, which names the sections (`<category>-collections`, `<category>-products`). */
  readonly category: string;
  /** A sanitary ware sub-category: its products alone. */
  readonly sub?: string;
  readonly locale: Locale;
}

/**
 * A listing's products as one section: each product as a card, grouped where the category groups them, with filters only
 * for the values the listed products hold; null when none is listed.
 */
function productsSection(category: string, listed: readonly ListedProduct[], locale: Locale): ReactElement | null {
  const t = siteTranslator(locale, "site.listing");
  const common = siteTranslator(locale, "site.common");
  const products = unitOf(siteTranslator(locale, "site.units"), "products");
  const groupOf = grouping(category, locale);
  const grouped = listed.map((product) => ({ product, group: groupOf === null ? null : groupOf(product) }));
  const ordered = groupOf === null ? grouped : [...grouped].sort((a, b) => (a.group?.rank ?? 0) - (b.group?.rank ?? 0));
  const options = ordered.map(({ product, group }) => optionsOf(product, group));
  const items: readonly FilterItem[] = ordered.map(({ product, group }, index) => ({
    id: product.id,
    name: product.name,
    values: valuesFrom(options[index] ?? {}),
    card: cardOf(product, locale),
    ...(group === null ? {} : { group: { id: group.id, title: group.title } }),
  }));
  if (items.length === 0) return null;
  const facets = facetsFrom(
    [
      { id: "brand", label: t("facets.brand") },
      { id: "function", label: t("facets.function") },
      { id: "collection", label: t("facets.collection") },
      { id: "finish", label: t("facets.finish") },
    ],
    options,
  );
  return (
    <section aria-labelledby={`${category}-products`}>
      <SectionHeading id={`${category}-products`} title={common("products")} kicker={countLabel(items.length, products)} />
      <FilterBar
        facets={facets}
        items={items}
        grid="models"
        countUnit={products}
        emptyTitle={common("noProductsMatch")}
        visitHref={pageHref("contact", locale)}
        {...(groupOf === null ? {} : { groupNav: true })}
      />
    </section>
  );
}

/** The listing's two sections; null when the category holds nothing at this stage. */
export async function ProductListing({ category, sub, locale }: ProductListingProps): Promise<ReactElement | null> {
  const common = siteTranslator(locale, "site.common");
  const units = siteTranslator(locale, "site.units");
  const collections = await categoryCollections(category, locale);
  const listed = (await categoryProducts(category, locale)).filter((product) => sub === undefined || product.sub === sub);
  const products = productsSection(category, listed, locale);
  if (collections.length === 0 && products === null) return null;
  return (
    <div className="site-listing">
      {collections.length === 0 ? null : (
        <section aria-labelledby={`${category}-collections`}>
          <SectionHeading id={`${category}-collections`} title={common("collections")} kicker={countLabel(collections.length, unitOf(units, "collections"))} />
          <div className="ad-grid ad-grid--collections">{collections.map(({ card }, index) => card(index < 3))}</div>
        </section>
      )}
      {products}
    </div>
  );
}

/**
 * The products of a category that belong to no collection, as one section (round 17, wave 8, BR-06): no collection's page
 * lists them, so a category without a listing of its own lists them after its collections; null when it has none.
 */
export async function LooseProducts({ category, locale }: { readonly category: string; readonly locale: Locale }): Promise<ReactElement | null> {
  return productsSection(category, await looseProducts(category, locale), locale);
}

/** A category's products that belong to no collection, in the listing's order. */
export async function looseProducts(category: string, locale: Locale): Promise<readonly ListedProduct[]> {
  return (await categoryProducts(category, locale)).filter((product) => product.collection === null);
}

/** How many products the listing holds, for the page's kicker: those of the sub-category when it is given. */
export async function productCount(category: string, locale: Locale, sub?: string): Promise<number> {
  return (await categoryProducts(category, locale)).filter((product) => sub === undefined || product.sub === sub).length;
}
