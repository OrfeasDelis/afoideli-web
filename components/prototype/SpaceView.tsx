// A space page (/spaces/<space>), round 9: the hero (breadcrumb, the space's name; round 13, task 4), the space's categories
// as Home's category rows, then its collections as the listings' own cards, then the assist block. A space whose data gives no
// collection shows no «Συλλογές» heading. Composition from existing pieces only (SITE_PLAN.md 3.3, the listing frame).
import { Fragment, type ReactElement } from "react";
import { Assist } from "@/components/ds/Assist";
import { CategoryTiles } from "@/components/floor-bath/home/CategoriesSection";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { SiteMain } from "@/components/site/Rhythm";
import { getSite } from "@/lib/content";
import { categoryEntries } from "./categories";
import { cardOf, loadRecordCollectionRefs } from "./CollectionCards";
import { HREF } from "./nav";
import { countLabel, HOME_TRAIL } from "./trails";
import { spaceCollectionRefs, type Space } from "./spaces";

const COUNT_CATEGORIES = { one: "κατηγορία", other: "κατηγορίες" } as const;
const COUNT_COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;

export async function SpaceView({ space }: { readonly space: Space }): Promise<ReactElement> {
  const [site, entries, records] = await Promise.all([getSite("el"), categoryEntries(), loadRecordCollectionRefs()]);
  const rows = space.categoryIds.flatMap((id) => entries.filter((entry) => entry.id === id));
  const refs = spaceCollectionRefs(space, records);
  const cards = (await Promise.all(refs.map((ref, index) => cardOf(ref, index)))).flatMap((card, index) => (card === null ? [] : [{ key: `${refs[index]?.kind}-${refs[index]?.id}`, card }]));
  return (
    <SiteMain>
      <PageHero variant="split" size="display" trail={HOME_TRAIL} kicker="Χώρος" title={space.label} />
      <div className="ad-wrap">
        <div className="site-listing">
          <section aria-labelledby="space-categories">
            <SectionHeading id="space-categories" kicker={countLabel(rows.length, COUNT_CATEGORIES)} title="Κατηγορίες" />
            <CategoryTiles categories={rows} />
          </section>
          {cards.length === 0 ? null : (
            <section aria-labelledby="space-collections">
              <SectionHeading id="space-collections" kicker={countLabel(cards.length, COUNT_COLLECTIONS)} title="Συλλογές" />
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
