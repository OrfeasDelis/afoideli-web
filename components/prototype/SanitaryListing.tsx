// Είδη υγιεινής: the Ceramica Cielo products from the supplier data, under the sub-category the supplier files them in
// (Λεκάνες – Μπιντέ, Νιπτήρες; the data has none for Μπανιέρες). The Itaca collection card leads to the collection page
// with its configurator; each washbasin's card leads to the configurator with that washbasin chosen, and the WCs, bidets
// and the floor module to their record pages. A card leads with its name as the supplier prints it, then what it is.
// Round 17: in the page's language, the data's own words and the listing's from messages (site.listing).
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { Notice } from "@/components/ds/Feedback";
import { FilterBar, type FilterFacet, type FilterItem } from "@/components/ds/FilterBar";
import { ModelCard } from "@/components/ds/ModelCard";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { unitOf } from "@/components/site/i18n";
import { getCollection } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { BRAND_NAMES, CIELO_ITEMS, facetsFor, imageView, productHref, valuesOf, type CatalogueItem } from "./catalogue";
import { categoryRecordCards } from "./category-records";
import { siteTranslator } from "./messages";
import { pageHref, type SanitarySub } from "./nav";
import { countLabel } from "./trails";

/** The product listing's groups, in this order, each titled by its plural (site.listing.groups). */
const GROUPS = [{ function: "washbasin" }, { function: "wc" }, { function: "bidet" }] as const;
/** The group of the other datasets' records (Flow), titled by its brand's name. */
const OTHER_GROUP = { id: "sanitary-group-other", title: "Kronos" } as const;
const groupId = (functionId: string): string => `sanitary-group-${functionId}`;

/**
 * The two photographs that show the product on its own, on a plain ground (judged by looking at the supplier's images, as
 * the data has no field for it): they are contained on stone and never cropped. The others are scenes, which cover the frame.
 */
const ISOLATED_SLUGS: ReadonlySet<string> = new Set([
  "ceramica-cielo-itaca-washbasin-symmetrical-cabinet",
  "ceramica-cielo-itaca-floor-module-40",
]);

/** Where a washbasin's card leads: the configurator with that washbasin chosen (its type, cabinet and width). */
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

function cardHref(item: CatalogueItem, locale: Locale): string {
  const query = CONFIGURATOR_QUERY[item.slug];
  return query === undefined ? productHref(item, locale) : `${pageHref("itaca", locale)}?${query}#configurator`;
}

/** A Cielo product's card in the page's language. */
export function sanitaryCard(item: CatalogueItem, locale: Locale): ReactElement {
  const installation = item.installations.map((entry) => entry.label[locale]).join(" · ");
  return createElement(ModelCard, {
    key: item.id,
    id: item.id,
    brand: BRAND_NAMES[item.brand],
    name: item.code,
    href: cardHref(item, locale),
    type: installation === "" ? item.type[locale] : `${item.type[locale]} · ${installation}`,
    status: item.flagged ? siteTranslator(locale, "site.common")("inReview") : undefined,
    image: imageView(item.image, locale),
    imageMode: ISOLATED_SLUGS.has(item.slug) ? "isolated" : "context",
  });
}

/** The Itaca collection's card, also on the space pages, in the page's language. */
export function itacaCollectionCard(record: NonNullable<Awaited<ReturnType<typeof getCollection>>>, locale: Locale, eager = true): ReactElement {
  return createElement(CollectionCard, {
    id: record.id,
    brand: BRAND_NAMES["ceramica-cielo"],
    name: record.name,
    href: pageHref("itaca", locale),
    summary: record.summary,
    facts: [countLabel(CIELO_ITEMS.length, unitOf(siteTranslator(locale, "site.units"), "products"))],
    colours: [],
    image: record.media.card,
    eager,
  });
}

/** Itaca's card, then the cards of the other sanitary ware records (round 17: a new record joins the page with no code). */
async function ItacaCard({ locale }: { readonly locale: Locale }): Promise<ReactElement | null> {
  const record = await getCollection(locale, "ceramica-cielo-itaca");
  const lead = record === null ? [] : [itacaCollectionCard(record, locale)];
  const cards = [...lead, ...(await categoryRecordCards("sanitary", locale, ["ceramica-cielo-itaca"], lead.length))];
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="sanitary-collections">
      <SectionHeading
        id="sanitary-collections"
        title={siteTranslator(locale, "site.common")("collections")}
        kicker={countLabel(cards.length, unitOf(siteTranslator(locale, "site.units"), "collections"))}
      />
      <div className="ad-grid ad-grid--collections">{cards}</div>
    </section>
  );
}

interface SanitaryListingProps {
  readonly sub?: SanitarySub;
  /** The records of the other datasets filed under sanitary ware (Flow); shown under Όλα only, as the data gives them no sub-category. */
  readonly extra: readonly FilterItem[];
  readonly locale: Locale;
}

/** The brand facet when the listing holds products of more than one brand. */
function brandFacet(items: readonly CatalogueItem[], extra: readonly FilterItem[], label: string): readonly FilterFacet[] {
  if (extra.length === 0) return [];
  const options = [...new Set(items.map((item) => item.brand))].map((id) => ({ id: id as string, label: BRAND_NAMES[id] }));
  return [{ id: "brand", label, options: [...options, { id: "kronos", label: "Kronos" }] }];
}

export async function SanitaryListing({ sub, extra, locale }: SanitaryListingProps): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.listing");
  const common = siteTranslator(locale, "site.common");
  const products = unitOf(siteTranslator(locale, "site.units"), "products");
  const shown = CIELO_ITEMS.filter((item) => sub === undefined || item.sub === sub);
  const others = sub === undefined ? extra : [];
  const ordered = GROUPS.flatMap((group) => shown.filter((item) => item.function.id === group.function));
  const items: readonly FilterItem[] = [
    ...ordered.map((item) => ({
      id: item.id,
      name: item.code,
      values: valuesOf(item),
      card: sanitaryCard(item, locale),
      group: { id: groupId(item.function.id), title: GROUPS.some((group) => group.function === item.function.id) ? t(`groups.${item.function.id}`) : item.function.label[locale] },
    })),
    ...others.map((item) => ({ ...item, group: OTHER_GROUP })),
  ];
  if (items.length === 0) {
    return <Notice title={t("noEntriesTitle")}>{t("noEntriesText")}</Notice>;
  }
  const facets = [...brandFacet(shown, others, t("facets.brand")), ...facetsFor(shown, false, locale, t)];
  return (
    <div className="site-listing">
      {await ItacaCard({ locale })}
      <section aria-labelledby="sanitary-products">
        <SectionHeading id="sanitary-products" title={common("products")} kicker={countLabel(items.length, products)} />
        <FilterBar facets={facets} items={items} grid="models" countUnit={products} emptyTitle={common("noProductsMatch")} visitHref={pageHref("contact", locale)} groupNav />
      </section>
    </div>
  );
}
