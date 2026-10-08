// A space page (/spaces/<space>), round 9: the page intro (the space's name, no sentence of its own), the space's categories
// as Home's category rows, then its collections as the listings' own cards, then the assist block. A space whose data gives no
// collection shows no «Συλλογές» heading. Composition from existing pieces only (SITE_PLAN.md 3.3, the listing frame).
import { Fragment, createElement, type ReactElement } from "react";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demo } from "@/components/ds-preview/demo/data";
import { Assist } from "@/components/ds/Assist";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { CategoryIndex } from "@/components/site/CategoryIndex";
import { HeadRow } from "@/components/site/HeadRow";
import { PageIntro, SiteMain } from "@/components/site/Rhythm";
import { getCollection, getSite } from "@/lib/content";
import { categoryEntries } from "./categories";
import { kitchenCard } from "./CategoryViews";
import { collectionHref, HREF } from "./nav";
import { itacaCollectionCard } from "./SanitaryListing";
import { spaceCollectionRefs, type Space, type SpaceCollectionRef } from "./spaces";
import { recordCollectionCard } from "./RecordCollectionView";
import { nostromoCollectionCard, octoCollectionCard } from "./TapsListing";

const COUNT_COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;

async function cardOf(ref: SpaceCollectionRef, index: number): Promise<ReactElement | null> {
  const eager = index < 3;
  if (ref.kind === "kitchen") return kitchenCard(eager);
  if (ref.kind === "tile") {
    const collection = demo.collections.find((entry) => entry.id === ref.id);
    return collection === undefined ? null : createElement(CollectionCard, collectionCardProps([collection, { lang: "el", href: collectionHref(collection.id), eager }]));
  }
  const record = await getCollection("el", ref.id);
  if (record === null) return null;
  if (ref.id === "zucchetti-octo-x") return octoCollectionCard(record, eager);
  if (ref.id === "fantini-nostromo") return nostromoCollectionCard(record, eager);
  if (ref.id === "scavolini-poetica") return recordCollectionCard(record, HREF.poetica, eager);
  return itacaCollectionCard(record, eager);
}

export async function SpaceView({ space }: { readonly space: Space }): Promise<ReactElement> {
  const [site, entries] = await Promise.all([getSite("el"), categoryEntries()]);
  const rows = space.categoryIds.flatMap((id) => entries.filter((entry) => entry.id === id));
  const refs = spaceCollectionRefs(space);
  const cards = (await Promise.all(refs.map((ref, index) => cardOf(ref, index)))).flatMap((card, index) => (card === null ? [] : [{ key: `${refs[index]?.kind}-${refs[index]?.id}`, card }]));
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title={space.label} />
        <div className="site-listing">
          <section aria-labelledby="space-categories">
            <HeadRow id="space-categories" title="Κατηγορίες" />
            <CategoryIndex entries={rows} />
          </section>
          {cards.length === 0 ? null : (
            <section aria-labelledby="space-collections">
              <HeadRow id="space-collections" title="Συλλογές" count={{ value: cards.length, unit: COUNT_COLLECTIONS }} />
              <div className="ad-grid ad-grid--collections">
                {cards.map(({ key, card }) => (
                  <Fragment key={key}>{card}</Fragment>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
      <div className="ad-wrap">
        <Assist title={site.assist.title} body={site.assist.body} visitHref={HREF.contact} />
      </div>
    </SiteMain>
  );
}
