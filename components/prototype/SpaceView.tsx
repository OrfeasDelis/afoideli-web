// A space page (/spaces/<space>), round 9: the hero (breadcrumb, the space's name; round 13, task 4), the space's categories
// as Home's category rows, then its collections as the listings' own cards, then the assist block. A space whose data gives no
// collection shows no «Συλλογές» heading. Composition from existing pieces only (SITE_PLAN.md 3.3, the listing frame).
// Round 17: in the page's language, its words from messages.
import { Fragment, type ReactElement } from "react";
import { Assist } from "@/components/ds/Assist";
import { CategoryTiles } from "@/components/floor-bath/home/CategoriesSection";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf } from "@/components/site/i18n";
import { getSite } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { categoryEntries } from "./categories";
import { cardOf, loadRecordCollectionRefs } from "./CollectionCards";
import { siteTranslator } from "./messages";
import { pageHref } from "./nav";
import { countLabel, homeTrail } from "./trails";
import { spaceCollectionRefs, spaceLabel, type Space } from "./spaces";

export async function SpaceView({ space, locale }: { readonly space: Space; readonly locale: Locale }): Promise<ReactElement> {
  const common = siteTranslator(locale, "site.common");
  const units = siteTranslator(locale, "site.units");
  const [site, entries, records] = await Promise.all([getSite(locale), categoryEntries(locale), loadRecordCollectionRefs()]);
  const rows = space.categoryIds.flatMap((id) => entries.filter((entry) => entry.id === id));
  const refs = spaceCollectionRefs(space, records);
  const cards = (await Promise.all(refs.map((ref, index) => cardOf(ref, index, locale)))).flatMap((card, index) =>
    card === null ? [] : [{ key: `${refs[index]?.kind}-${refs[index]?.id}`, card }],
  );
  return (
    <SiteMain>
      <PageHero
        variant="split"
        size="display"
        trail={homeTrail(locale, common)}
        kicker={siteTranslator(locale, "site.spaces")("kicker")}
        title={spaceLabel(space, siteTranslator(locale, "site.spaces"))}
      />
      <div className="ad-wrap">
        <div className="site-listing">
          <section aria-labelledby="space-categories">
            <SectionHeading id="space-categories" kicker={countLabel(rows.length, unitOf(units, "categories"))} title={common("categories")} />
            <CategoryTiles categories={rows} />
          </section>
          {cards.length === 0 ? null : (
            <section aria-labelledby="space-collections">
              <SectionHeading id="space-collections" kicker={countLabel(cards.length, unitOf(units, "collections"))} title={common("collections")} />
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
        <Assist title={site.assist.title} body={site.assist.body} visitHref={pageHref("contact", locale)} />
      </div>
    </SiteMain>
  );
}
