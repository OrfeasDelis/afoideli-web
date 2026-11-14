// A space page (/spaces/<space>), round 9: the page intro (the space's name, no sentence of its own), the space's categories
// as Home's category rows, then its collections as the listings' own cards, then the assist block. A space whose data gives no
// collection shows no «Συλλογές» heading. Composition from existing pieces only (SITE_PLAN.md 3.3, the listing frame).
import { Fragment, type ReactElement } from "react";
import { Assist } from "@/components/ds/Assist";
import { CategoryIndex } from "@/components/site/CategoryIndex";
import { HeadRow } from "@/components/site/HeadRow";
import { PageIntro, SiteMain } from "@/components/site/Rhythm";
import { getSite } from "@/lib/content";
import { categoryEntries } from "./categories";
import { cardOf } from "./CollectionCards";
import { HREF } from "./nav";
import { spaceCollectionRefs, type Space } from "./spaces";

const COUNT_COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;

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
