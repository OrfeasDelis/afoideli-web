// The overlays fixture page of the preview route (step 1.9; SITE_PLAN.md 3.3 and 3.9): a page composed as the layout
// will compose one (step 5), so that the end-to-end tests open each ported overlay from its real button and prove it
// stays fixed to the window on a scrolled page (tests/e2e/overlays.spec.ts). The header names the drawers' ids; the main
// holds a filtered listing of two collection cards, whose «Φίλτρα» button opens the filter sheet below 1024px, a model
// card, and a spacer that lets the page scroll; after the main come the mobile navigation, which the menu button opens
// below 1024px, the search drawer and the saved list. Every card's save toggle raises the layout's toast, the page's
// one. Every drawer is closed and modal, as on a page. The views come from the vendored demo data (overlays-data.ts);
// the showrooms' phones and the search index are the preview route's (components/ds-preview/demo).
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactElement } from "react";
import { CollectionCard } from "@/components/ui/CollectionCard";
import { FilterBar, type FilterItem } from "@/components/ui/FilterBar";
import { MobileNav } from "@/components/ui/MobileNav";
import { ModelCard } from "@/components/ui/ModelCard";
import { SearchDrawer } from "@/components/ui/Search";
import { Shortlist } from "@/components/ui/Shortlist";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { mobileNavShowrooms } from "./demo/props/mobile-nav";
import { demoSearchIndex } from "./demo/search";
import { brandFacet, listedCollections, listedModel, OVERLAY_IDS, PREVIEW_HREF, PREVIEW_LANGUAGES, sectionLinks } from "./overlays-data";
import type { PreviewPageProps } from "./types";

/** The system's header sections, by their dictionary keys (tpl.header): the site's own come from content in step 5. */
const SECTIONS = ["company", "products", "brands", "moodboard", "contact"] as const;

/** Room below the content for the end-to-end tests to scroll 2000px at any window height up to 2000px. */
const SPACER_STYLE: CSSProperties = { height: "4000px" };

/** The listing: the two collection cards in the system's grid, filtered by brand. */
function Listing({ locale }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  const collections = listedCollections(locale);
  const items: readonly FilterItem[] = collections.map((listed, index) => ({
    id: listed.id,
    name: listed.name,
    values: { brand: [listed.brandId] },
    card: (
      <CollectionCard
        id={listed.id}
        brand={listed.brand}
        name={listed.name}
        href={PREVIEW_HREF}
        summary={listed.summary}
        facts={listed.facts}
        colours={[]}
        image={listed.image}
        eager={index === 0}
      />
    ),
  }));
  return (
    <FilterBar
      facets={[brandFacet(ds("facets.brand"), collections)]}
      items={items}
      grid="collections"
      countUnit={{ one: ds("collection1"), other: ds("collections") }}
      emptyTitle={ds("emptyTitle")}
      visitHref={PREVIEW_HREF}
    />
  );
}

export function OverlaysPreview({ locale }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  const sections = sectionLinks(SECTIONS.map((key) => [key, ds(key)] as const));
  const model = listedModel(locale);
  return (
    <>
      <SiteHeader homeHref={PREVIEW_HREF} sections={sections} languages={PREVIEW_LANGUAGES} {...OVERLAY_IDS} />
      <main id="main">
        <div className="ad-wrap">
          <Listing locale={locale} />
          <div className="ad-grid ad-grid--models">
            <ModelCard
              id={model.id}
              brand={model.brand}
              collection={model.collection}
              name={model.name}
              href={PREVIEW_HREF}
              type={model.type}
              image={model.image}
              imageMode="context"
            />
          </div>
          <div style={SPACER_STYLE} />
        </div>
      </main>
      <MobileNav id={OVERLAY_IDS.drawerId} links={sections} languages={PREVIEW_LANGUAGES} showrooms={mobileNavShowrooms(locale)} />
      <SearchDrawer id={OVERLAY_IDS.searchId} index={demoSearchIndex(locale)} adviserHref={PREVIEW_HREF} />
      <Shortlist id={OVERLAY_IDS.listId} enquiryHref={PREVIEW_HREF} />
    </>
  );
}
