// Μπαταρίες: the Zucchetti products from the supplier data. The collections come first (Octo X and Fantini Nostromo, each
// leading to its collection page), then every faucet as a card that leads with its function and installation, then
// its code, with filters only for the fields the data holds. A companion series (Helm) has no page, so it has no collection
// card: its products stay in the listing below, with their series label. Round 17: in the page's language, the data's own
// words and the listing's from messages.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { FilterBar, type FilterItem } from "@/components/ds/FilterBar";
import { ModelCard } from "@/components/ds/ModelCard";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { unitOf } from "@/components/site/i18n";
import { getCollection } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { BRAND_NAMES, facetsFor, imageView, productHref, valuesOf, ZUCCHETTI_ITEMS, type CatalogueItem } from "./catalogue";
import { categoryRecordCards } from "./category-records";
import { siteTranslator } from "./messages";
import { collectionPageHref, pageHref } from "./nav";
import { countLabel } from "./trails";
import { recordCollectionCard } from "./record-collection-card";

/** The groups of the product listing, in this order: what the faucet is for. */
const FUNCTION_ORDER = ["basin", "bidet", "shower-bath"] as const;
const groupId = (functionId: string): string => `taps-group-${functionId}`;

/** How many finishes, «6 φινιρίσματα», in the page's language. */
const finishCount = (count: number, locale: Locale): string => countLabel(count, unitOf(siteTranslator(locale, "site.units"), "finishes"));

/** The card of a faucet: the function and installation first, then the supplier's code and its finishes, in the page's language. */
export function faucetCard(item: CatalogueItem, locale: Locale): ReactElement {
  const common = siteTranslator(locale, "site.common");
  const installation = item.installations.map((entry) => entry.label[locale]).join(" · ");
  return createElement(ModelCard, {
    key: item.id,
    id: item.id,
    brand: BRAND_NAMES[item.brand],
    collection: item.series,
    name: item.type[locale],
    href: productHref(item, locale),
    type: installation === "" ? item.function.label[locale] : `${item.function.label[locale]} · ${installation}`,
    facts: [common("code", { code: item.code }), finishCount(item.finishes?.length ?? 0, locale)],
    status: item.flagged ? common("inReview") : undefined,
    image: imageView(item.image, locale),
    imageMode: "isolated",
  });
}

/** The Octo X collection's card, also on the space pages and the Collections index: it leads to the collection's page. */
export function octoCollectionCard(octo: NonNullable<Awaited<ReturnType<typeof getCollection>>>, locale: Locale, eager = true): ReactElement {
  const octoCount = ZUCCHETTI_ITEMS.filter((item) => item.series === "Octo X").length;
  return createElement(CollectionCard, {
    key: "octo-x",
    id: octo.id,
    brand: BRAND_NAMES.zucchetti,
    name: octo.name,
    href: collectionPageHref(octo.slug, locale),
    summary: octo.summary,
    facts: [countLabel(octoCount, unitOf(siteTranslator(locale, "site.units"), "products")), finishCount(6, locale)],
    colours: [],
    image: octo.media.card,
    eager,
  });
}

/** The Fantini Nostromo collection's card, after Octo X: a collection of its own record, with its own page. */
export function nostromoCollectionCard(record: NonNullable<Awaited<ReturnType<typeof getCollection>>>, locale: Locale, eager = true): ReactElement {
  return recordCollectionCard(record, pageHref("nostromo", locale), { collection: siteTranslator(locale, "site.collection"), units: siteTranslator(locale, "site.units") }, eager);
}

function SeriesCards({ cards }: { readonly cards: readonly ReactElement[] }): ReactElement {
  return <div className="ad-grid ad-grid--collections">{cards}</div>;
}

export async function TapsListing({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.listing");
  const common = siteTranslator(locale, "site.common");
  const units = siteTranslator(locale, "site.units");
  const products = unitOf(units, "products");
  const [octo, nostromo] = await Promise.all([getCollection(locale, "zucchetti-octo-x"), getCollection(locale, "fantini-nostromo")]);
  const lead = [...(octo === null ? [] : [octoCollectionCard(octo, locale)]), ...(nostromo === null ? [] : [nostromoCollectionCard(nostromo, locale)])];
  // Round 17: the other tap records follow, read from the records, so a new collection joins the page with no code.
  const series = [...lead, ...(await categoryRecordCards("taps", locale, ["zucchetti-octo-x", "fantini-nostromo"], lead.length))];
  const ordered = FUNCTION_ORDER.flatMap((id) => ZUCCHETTI_ITEMS.filter((item) => item.function.id === id));
  const items: readonly FilterItem[] = ordered.map((item) => ({
    id: item.id,
    name: item.type[locale],
    values: valuesOf(item),
    card: faucetCard(item, locale),
    group: { id: groupId(item.function.id), title: item.function.label[locale] },
  }));
  return (
    <div className="site-listing">
      <section aria-labelledby="taps-collections">
        <SectionHeading id="taps-collections" title={common("collections")} kicker={countLabel(series.length, unitOf(units, "collections"))} />
        <SeriesCards cards={series} />
      </section>
      <section aria-labelledby="taps-products">
        <SectionHeading id="taps-products" title={common("products")} kicker={countLabel(items.length, products)} />
        <FilterBar facets={facetsFor(ZUCCHETTI_ITEMS, true, locale, t)} items={items} grid="models" countUnit={products} emptyTitle={common("noProductsMatch")} visitHref={pageHref("contact", locale)} groupNav />
      </section>
    </div>
  );
}
