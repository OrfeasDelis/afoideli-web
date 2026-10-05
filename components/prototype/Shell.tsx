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
import { categoryLabel, categoryLinks, HREF, productsPanelColumns, searchHref } from "./nav";

const IDS = { drawerId: "nav-drawer", searchId: "search-drawer", listId: "list-drawer" } as const;
/** The language the prototype is in; English is listed as "not in the prototype yet". */
const LANGUAGES = { el: HREF.home, en: HREF.soon } as const;
/** The catalogue column of the footer: the categories the system's footer lists, in its order. */
const FOOTER_CATEGORIES = ["tiles", "sanitary", "taps", "furniture", "parquet", "kitchens"] as const;

export async function Shell({ children }: { readonly children: ReactNode }): Promise<ReactElement> {
  const ds = await getTranslations("ds");
  const [site, showrooms, categories] = await Promise.all([getSite("el"), listShowrooms("el"), categoryEntries()]);
  const link = (href: string, label: string): LinkView => ({ href, label });
  const companyLinks: readonly LinkView[] = [
    link(HREF.soon, ds("company")),
    link(HREF.brands, ds("brands")),
    link(HREF.soon, ds("moodboard")),
    link(HREF.contact, ds("contact")),
  ];
  const sections: readonly HeaderSection[] = [
    { id: "company", label: ds("company"), href: HREF.soon },
    {
      id: "products",
      label: ds("products"),
      panel: {
        columns: productsPanelColumns(),
        previews: categories.map(({ id, label, line, href, image }) => ({ id, label, line, href, image })),
        links: [link(HREF.soon, ds("allProducts")), link(HREF.brands, ds("allBrands"))],
      },
    },
    { id: "brands", label: ds("brands"), href: HREF.brands },
    { id: "moodboard", label: ds("moodboard"), href: HREF.soon },
    { id: "contact", label: ds("contact"), href: HREF.contact },
  ];
  const index = demoSearchIndex("el").map((entry) => ({ ...entry, href: searchHref(entry.name) }));

  return (
    <SaveMarkProvider mark="plus">
      {/* site-frame scopes the prototype's own styles of the system's controls (styles/site.css); it draws no box. */}
      <div className="site-frame">
        <SiteHeader homeHref={HREF.home} sections={sections} languages={LANGUAGES} {...IDS} />
        {children}
        <Footer
          line={site.footer.line}
          columns={[
            {
              title: ds("products"),
              links: [
                ...FOOTER_CATEGORIES.map((id) => link(categoryLinks().find((entry) => entry.id === id)?.href ?? HREF.soon, categoryLabel(id))),
                link(HREF.soon, ds("allProducts")),
              ],
            },
            { title: ds("company"), links: companyLinks },
          ]}
          showrooms={showrooms.items.map((room) => ({
            name: room.name,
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
            links: categoryLinks().map(({ href, label }) => link(href, label)),
            all: link(HREF.soon, ds("allProducts")),
          }}
          links={[link(HREF.soon, ds("company")), link(HREF.brands, ds("brands")), link(HREF.soon, ds("moodboard")), link(HREF.contact, ds("contact"))]}
          languages={LANGUAGES}
          showrooms={showrooms.items.map((room) => ({ name: room.name, phone: phoneLink(room.phones[0] ?? "") }))}
        />
        <SearchDrawer id={IDS.searchId} index={index} adviserHref={HREF.contact} />
        <Shortlist id={IDS.listId} enquiryHref={HREF.enquiry} />
      </div>
    </SaveMarkProvider>
  );
}
