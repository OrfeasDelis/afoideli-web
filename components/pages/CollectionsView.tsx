// The Collections index (/collections): every collection on one page, with the page intro, the FilterBar (facets brand
// and category; sort; count; chips; empty state), the CollectionCard grid and the assist block. The cards are the
// listings' own (catalogue-records.ts), so the index holds what the category pages hold and no list of its own, in the
// category list's order. A facet's options come from the cards' brand and category; a facet is offered only when the
// listing holds at least two values for it. The hero counts what the index holds. In the page's language, its words
// from messages; every collection record served at this stage.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { CollectionCardProps } from "@/components/ui/CollectionCard";
import { FilterBar, type FilterFacet, type FilterItem } from "@/components/ui/FilterBar";
import { PageHero } from "@/components/templates/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf, useSiteLocale } from "@/components/site/i18n";
import { getSite } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { allCollections } from "./catalogue-records";
import { categoryLabel, navCategoryIds, pageHref } from "./nav";
import { SiteAssist } from "./SiteAssist";
import { countLabel, homeTrail } from "./trails";

/** One collection of the index: its id, its card as the listings draw it, and what the facets read of it. */
export interface CollectionEntry {
  readonly id: string;
  readonly card: ReactElement<CollectionCardProps>;
  readonly name: string;
  readonly brand: string;
  readonly categoryId: string;
}

/**
 * Every collection the catalogue lists under a category of the taxonomy, with its card in the page's language, in the
 * category list's order, each category's in the catalogue's order.
 */
export async function loadCollectionEntries(locale: Locale): Promise<readonly CollectionEntry[]> {
  const order = navCategoryIds();
  const rank = (category: string): number => order.indexOf(category);
  const listed = (await allCollections(locale))
    .flatMap((entry, index) => (entry.view.category !== null && order.includes(entry.view.category) ? [{ entry, index, category: entry.view.category }] : []))
    .sort((a, b) => rank(a.category) - rank(b.category) || a.index - b.index);
  return listed.map(({ entry: { view, card }, category }, index) => ({
    id: view.id,
    card: card(index < 3) as ReactElement<CollectionCardProps>,
    name: view.name,
    brand: view.brand.name,
    categoryId: category,
  }));
}

/** An option's id from its label: letters, digits and hyphens. */
const optionId = (label: string): string => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** One facet from the entries' values, options in the order they first appear; none when fewer than two exist. */
function facetOf(id: string, label: string, options: readonly { readonly id: string; readonly label: string }[]): readonly FilterFacet[] {
  const distinct = options.filter((option, index) => options.findIndex((other) => other.id === option.id) === index);
  return distinct.length < 2 ? [] : [{ id, label, options: distinct }];
}

/** The facets «Brand» and «Κατηγορία», built from the cards' own data, named by the site.listing messages given. */
export function collectionFacets(entries: readonly CollectionEntry[], locale: Locale, labels: { readonly brand: string; readonly category: string }): readonly FilterFacet[] {
  return [
    ...facetOf("brand", labels.brand, entries.map(({ brand }) => ({ id: optionId(brand), label: brand }))),
    ...facetOf("category", labels.category, entries.map(({ categoryId }) => ({ id: categoryId, label: categoryLabel(categoryId, locale) }))),
  ];
}

export function CollectionsView({ entries, assist }: { readonly entries: readonly CollectionEntry[]; readonly assist: { readonly title: string; readonly body: string } }): ReactElement {
  const t = useTranslations("site.collectionsPage");
  const listing = useTranslations("site.listing");
  const common = useTranslations("site.common");
  const ds = useTranslations("ds");
  const collections = unitOf(useTranslations("site.units"), "collections");
  const locale = useSiteLocale();
  const items: readonly FilterItem[] = entries.map(({ id, card, name, brand, categoryId }) => ({
    id,
    name,
    values: { brand: [optionId(brand)], category: [categoryId] },
    card,
  }));
  // Nothing listed (the production stage before a collection is published): said plainly, as an empty category's page
  // says it, with no filter, sort or count, and no filters' empty state.
  if (entries.length === 0) {
    return (
      <SiteMain>
        <PageHero variant="split" trail={homeTrail(locale, common)} kicker={listing("nothingListed")} title={common("collections")} deck={t("notListed")} />
        <SiteAssist assist={assist} visitHref={pageHref("contact", locale)} />
      </SiteMain>
    );
  }
  return (
    <SiteMain>
      <PageHero
        variant="split"
        trail={homeTrail(locale, common)}
        kicker={t("kicker", { collections: countLabel(entries.length, collections), brands: new Set(entries.map(({ brand }) => brand)).size })}
        title={common("collections")}
        deck={t("deck")}
      />
      <div className="ad-wrap">
        {/* The cards' h2, as the category pages title their collections; hidden, since the h1 says it already. Without
            it the card names' h3 would follow the h1, and a screen reader would announce a missing section. */}
        <h2 className="ad-sr">{common("collections")}</h2>
        <FilterBar
          facets={collectionFacets(entries, locale, { brand: listing("facets.brand"), category: listing("facets.category") })}
          items={items}
          grid="collections"
          countUnit={collections}
          emptyTitle={ds("emptyTitle")}
          visitHref={pageHref("contact", locale)}
        />
      </div>
      <SiteAssist assist={assist} visitHref={pageHref("contact", locale)} />
    </SiteMain>
  );
}

/** The page: the entries and the site's assist block, read here so the page file stays thin. */
export async function CollectionsPage({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  const [site, entries] = await Promise.all([getSite(locale), loadCollectionEntries(locale)]);
  return <CollectionsView entries={entries} assist={site.assist} />;
}
