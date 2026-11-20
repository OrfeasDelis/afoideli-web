// A space page (/spaces/<space>), round 9: the hero (breadcrumb, the space's name; round 13, task 4), the space's categories
// as Home's category rows, then its collections as the listings' own cards, then the assist block. A space whose data gives no
// collection shows no «Συλλογές» heading. Composition from existing pieces only (SITE_PLAN.md 3.3, the listing frame).
// Round 17: in the page's language, its words from messages.
import type { ReactElement } from "react";
import { Assist } from "@/components/ds/Assist";
import { CategoryTiles } from "@/components/floor-bath/home/CategoriesSection";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf } from "@/components/site/i18n";
import { getSite } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { categoryEntries } from "./categories";
import { allCollections } from "./catalogue-records";
import { siteTranslator } from "./messages";
import { pageHref } from "./nav";
import { countLabel, homeTrail } from "./trails";
import { spaceCollections, spaceLabel, type Space } from "./spaces";

export async function SpaceView({ space, locale }: { readonly space: Space; readonly locale: Locale }): Promise<ReactElement> {
  const common = siteTranslator(locale, "site.common");
  const units = siteTranslator(locale, "site.units");
  const [site, entries, listed] = await Promise.all([getSite(locale), categoryEntries(locale), allCollections(locale)]);
  const rows = space.categoryIds.flatMap((id) => entries.filter((entry) => entry.id === id));
  const held = spaceCollections(
    space,
    listed.map(({ view, card }) => ({ id: view.id, category: view.category, outdoor: view.applications.includes("outdoor"), card })),
  );
  const cards = held.map(({ card }, index) => card(index < 3));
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
              <div className="ad-grid ad-grid--collections">{cards}</div>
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
