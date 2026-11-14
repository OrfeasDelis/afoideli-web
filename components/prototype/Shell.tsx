// The prototype's frame around every page: the system's header, footer, mobile navigation, search and saved list,
// from the vendored components (SITE_PLAN.md 3.3). The footer's showrooms, company name and line come from the seed
// content through @/lib/content (so the line is the seed's labelled placeholder); the search index is the demo
// dataset's, with every result leading to a prototype page.
import { getTranslations } from "next-intl/server";
import type { ReactElement, ReactNode } from "react";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { Footer } from "@/components/ds/Footer";
import { MobileNav } from "@/components/ds/MobileNav";
import { SaveMarkProvider } from "@/components/ds/SaveButton";
import { SearchDrawer } from "@/components/ds/Search";
import { Shortlist } from "@/components/ds/Shortlist";
import { SiteHeader, type HeaderSection } from "@/components/ds/SiteHeader";
import type { LinkView } from "@/components/ds/types";
import { getSite, listShowrooms } from "@/lib/content";
import { categoryEntries } from "./categories";
import { categoryNavLinks, HREF, productsPanelColumns, searchHref, showroomHref, spaceHref } from "./nav";
import { SiteFrame } from "./SiteFrame";
import { SPACES } from "./spaces";

const IDS = { drawerId: "nav-drawer", searchId: "search-drawer", listId: "list-drawer" } as const;
/** The spaces' group in the Products menu, and their row in the mobile navigation (round 9). */
const SPACES_LABEL = "Χώροι:";
const SPACES_TITLE = "Χώροι";
/** The language the prototype is in; English answers no page, so its link is left out. */
const LANGUAGES = { el: HREF.home } as const;

export async function Shell({ children }: { readonly children: ReactNode }): Promise<ReactElement> {
  const ds = await getTranslations("ds");
  const nav = await getTranslations("site.nav");
  const [site, showrooms, categories] = await Promise.all([getSite("el"), listShowrooms("el"), categoryEntries()]);
  const link = (href: string, label: string): LinkView => ({ href, label });
  const companyLinks: readonly LinkView[] = [
    link(HREF.soon, ds("company")),
    link(HREF.brands, ds("brands")),
    link(HREF.soon, ds("moodboard")),
    link(HREF.showrooms, ds("showrooms")),
    link(HREF.contact, ds("contact")),
    link(HREF.credits, nav("credits")),
  ];
  const spaceLinks = SPACES.map((space) => link(spaceHref(space.id), space.label));
  const sections: readonly HeaderSection[] = [
    {
      id: "products",
      label: ds("products"),
      panel: {
        columns: productsPanelColumns(),
        previews: categories.map(({ id, label, line, href, image }) => ({ id, label, line, href, image })),
        links: [link(HREF.categories, ds("allProducts")), link(HREF.collections, nav("allCollections")), link(HREF.brands, ds("allBrands"))],
        group: { label: SPACES_LABEL, links: spaceLinks },
      },
    },
    { id: "collections", label: nav("collections"), href: HREF.collections },
    { id: "brands", label: ds("brands"), href: HREF.brands },
    { id: "moodboard", label: ds("moodboard"), href: HREF.soon },
    { id: "showrooms", label: ds("showrooms"), href: HREF.showrooms },
    { id: "contact", label: ds("contact"), href: HREF.contact },
  ];
  // A result whose page the prototype has not built is left out: none leads to the shared page.
  const index = demoSearchIndex("el").flatMap((entry) => {
    const href = searchHref(entry.name);
    return href === undefined ? [] : [{ ...entry, href }];
  });

  return (
    <SaveMarkProvider mark="plus">
      {/* SiteFrame renders div.site-frame, which scopes the prototype's own styles of the system's controls (styles/site.css); it draws no box. */}
      <SiteFrame>
        <SiteHeader homeHref={HREF.home} sections={sections} languages={LANGUAGES} inverseLogo {...IDS} />
        {children}
        <Footer
          line={site.footer.line}
          columns={[
            {
              title: ds("products"),
              links: [...categoryNavLinks(), link(HREF.categories, ds("allProducts")), link(HREF.collections, nav("allCollections"))],
            },
            { title: ds("company"), links: companyLinks },
          ]}
          showrooms={showrooms.items.map((room) => ({
            name: room.name,
            href: showroomHref(room.id),
            address: room.address,
            phones: room.phones.map(phoneLink),
            hours: room.hours.map((line) => ({ days: line.daysShort ?? line.days, time: line.time })),
          }))}
          year={new Date().getFullYear()}
          company={site.company.name}
          languages={LANGUAGES}
          web={link(`https://${site.company.web}`, site.company.web)}
        />
        <MobileNav
          id={IDS.drawerId}
          products={{
            label: ds("products"),
            links: categoryNavLinks(),
            all: link(HREF.categories, ds("allProducts")),
          }}
          spaces={{ label: SPACES_TITLE, links: spaceLinks }}
          links={[link(HREF.collections, nav("collections")), link(HREF.brands, ds("brands")), link(HREF.soon, ds("moodboard")), link(HREF.showrooms, ds("showrooms")), link(HREF.contact, ds("contact"))]}
          languages={LANGUAGES}
          showrooms={showrooms.items.map((room) => ({ name: room.name, phone: phoneLink(room.phones[0] ?? "") }))}
        />
        <SearchDrawer id={IDS.searchId} index={index} adviserHref={HREF.contact} />
        <Shortlist id={IDS.listId} enquiryHref={HREF.enquiry} />
      </SiteFrame>
    </SaveMarkProvider>
  );
}
