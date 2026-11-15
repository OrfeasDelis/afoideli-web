// The Collections index (/collections, round 11, task 4): every collection on one page, as SITE_PLAN.md 3.3 composes it: the
// page intro, the FilterBar (facets brand and category; sort; count; chips; empty state), the CollectionCard grid, the assist
// block. The cards are the listings' own (CollectionCards.tsx, by the references spaces.ts gathers), so the index holds what
// the category pages hold and no list of its own. A facet's options come from the cards' brand and category; the system offers
// a facet only when the listing holds at least two values for it. The hero (round 13, task 4) counts what the index holds.
import type { ReactElement } from "react";
import { Assist } from "@/components/ds/Assist";
import type { CollectionCardProps } from "@/components/ds/CollectionCard";
import { FilterBar, type FilterFacet, type FilterItem } from "@/components/ds/FilterBar";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { getSite } from "@/lib/content";
import { cardOf, loadRecordCollectionRefs } from "./CollectionCards";
import { categoryLabel, HREF } from "./nav";
import { HOME_TRAIL } from "./trails";
import { allCollectionRefs, collectionCategoryId, type SpaceCollectionRef } from "./spaces";

const COUNT_COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
const DECK = "Κάθε συλλογή ανήκει σε ένα brand και σε μία κύρια κατηγορία. Φιλτράρετε ανά brand ή κατηγορία.";
const EMPTY_TITLE = "Καμία συλλογή δεν ταιριάζει με αυτά τα φίλτρα.";

/** One collection of the index: its reference, its card as the listings draw it, and what the facets read of it. */
export interface CollectionEntry {
  readonly ref: SpaceCollectionRef;
  readonly card: ReactElement<CollectionCardProps>;
  readonly name: string;
  readonly brand: string;
  readonly categoryId: string;
}

/** Every collection the spaces hold, with its card; one the data lacks is left out. */
export async function loadCollectionEntries(): Promise<readonly CollectionEntry[]> {
  const refs = allCollectionRefs(await loadRecordCollectionRefs());
  const cards = await Promise.all(refs.map((ref, index) => cardOf(ref, index)));
  return cards.flatMap((card, index) => {
    const ref = refs[index];
    return card === null || ref === undefined ? [] : [{ ref, card, name: card.props.name, brand: card.props.brand, categoryId: collectionCategoryId(ref) }];
  });
}

/** An option's id from its label: letters, digits and hyphens. */
const optionId = (label: string): string => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** One facet from the entries' values, options in the order they first appear; none when fewer than two exist. */
function facetOf(id: string, label: string, options: readonly { readonly id: string; readonly label: string }[]): readonly FilterFacet[] {
  const distinct = options.filter((option, index) => options.findIndex((other) => other.id === option.id) === index);
  return distinct.length < 2 ? [] : [{ id, label, options: distinct }];
}

/** The facets «Brand» and «Κατηγορία», built from the cards' own data. */
export function collectionFacets(entries: readonly CollectionEntry[]): readonly FilterFacet[] {
  return [
    ...facetOf("brand", "Brand", entries.map(({ brand }) => ({ id: optionId(brand), label: brand }))),
    ...facetOf("category", "Κατηγορία", entries.map(({ categoryId }) => ({ id: categoryId, label: categoryLabel(categoryId) }))),
  ];
}

export function CollectionsView({ entries, assist }: { readonly entries: readonly CollectionEntry[]; readonly assist: { readonly title: string; readonly body: string } }): ReactElement {
  const items: readonly FilterItem[] = entries.map(({ ref, card, name, brand, categoryId }) => ({
    id: `${ref.kind}-${ref.id}`,
    name,
    values: { brand: [optionId(brand)], category: [categoryId] },
    card,
  }));
  return (
    <SiteMain>
      <PageHero
        variant="split"
        trail={HOME_TRAIL}
        kicker={`${entries.length} ${entries.length === 1 ? COUNT_COLLECTIONS.one : COUNT_COLLECTIONS.other} · ${new Set(entries.map(({ brand }) => brand)).size} brands`}
        title="Συλλογές"
        deck={DECK}
      />
      <div className="ad-wrap">
        <FilterBar facets={collectionFacets(entries)} items={items} grid="collections" countUnit={COUNT_COLLECTIONS} emptyTitle={EMPTY_TITLE} visitHref={HREF.contact} />
      </div>
      <div className="ad-wrap">
        <Assist title={assist.title} body={assist.body} visitHref={HREF.contact} />
      </div>
    </SiteMain>
  );
}

/** The page: the entries and the site's assist block, read here so the page file stays thin. */
export async function CollectionsPage(): Promise<ReactElement> {
  const [site, entries] = await Promise.all([getSite("el"), loadCollectionEntries()]);
  return <CollectionsView entries={entries} assist={site.assist} />;
}
