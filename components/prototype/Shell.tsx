// The prototype's frame around every page: the Floor + Bath header and menu panel, the sitemap footer, and the saved list's
// drawer (round 13, task 1; the system's _ds_nav.js, ported in components/floor-bath). The menu's categories, library and
// showrooms, and the footer's columns, come from the site's navigation lists and the seed content through @/lib/content; the
// search index is the demo dataset's, with every result leading to a prototype page. The old header, footer, mobile navigation
// and search drawer stay in components/ds for the design-system preview.
import { getTranslations } from "next-intl/server";
import type { ReactElement, ReactNode } from "react";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { SaveMarkProvider } from "@/components/ds/SaveButton";
import { Shortlist } from "@/components/ds/Shortlist";
import { Footer } from "@/components/floor-bath/Footer";
import { getSearchIndex, getSite, listShowrooms } from "@/lib/content";
import { FrameNav } from "./FrameNav";
import { categoryNavLinks, HREF, productsPanelColumns, searchHref, spaceHref } from "./nav";
import { mergeSearchIndex } from "./search-index";
import { footerColumns, menuData, type ShellLabels } from "./shell-data";
import { SiteFrame } from "./SiteFrame";
import { SPACES } from "./spaces";

const LIST_ID = "list-drawer";
/** The spaces' group in the menu (round 9). */
const SPACES_TITLE = "Χώροι";

export async function Shell({ children }: { readonly children: ReactNode }): Promise<ReactElement> {
  const ds = await getTranslations("ds");
  const nav = await getTranslations("site.nav");
  const shell = await getTranslations("site.shell");
  const header = await getTranslations("tpl.header");
  const [site, showrooms, records] = await Promise.all([getSite("el"), listShowrooms("el"), getSearchIndex("el")]);
  const labels: ShellLabels = {
    allProducts: ds("allProducts"),
    allCollections: nav("allCollections"),
    collections: nav("collections"),
    brands: ds("brands"),
    moodboard: ds("moodboard"),
    showrooms: ds("showrooms"),
    contact: ds("contact"),
    library: shell("library"),
    spaces: SPACES_TITLE,
    startEnquiry: shell("startEnquiry"),
    products: shell("footerProducts"),
    visit: shell("footerVisit"),
    planVisit: shell("planVisit"),
    contactLink: shell("contactLink"),
    credits: nav("credits"),
  };
  const rooms = showrooms.items.map((room) => ({ id: room.id, name: room.name, address: room.address }));
  const spaces = SPACES.map((space) => ({ href: spaceHref(space.id), label: space.label }));
  // A result whose page the prototype has not built is left out: none leads to the shared page. Round 17: the content
  // layer's records follow, each page once, so a new record is found with no code.
  const demoIndex = demoSearchIndex("el").flatMap((entry) => {
    const href = searchHref(entry.name);
    return href === undefined ? [] : [{ ...entry, href }];
  });
  const index = mergeSearchIndex(demoIndex, records);

  return (
    <SaveMarkProvider mark="plus">
      {/* SiteFrame renders div.site-frame, which scopes the prototype's own styles of the system's controls (styles/site.css); it draws no box. */}
      <SiteFrame>
        <a className="ad-skip" href="#main">
          {header("skipLink")}
        </a>
        <FrameNav homeHref={HREF.home} listId={LIST_ID} menu={menuData(labels, productsPanelColumns(), spaces, rooms)} searchIndex={index} />
        {children}
        <Footer
          columns={footerColumns(labels, categoryNavLinks(), rooms, site.company.web)}
          year={new Date().getFullYear()}
          company={site.company.name}
        />
        <Shortlist id={LIST_ID} enquiryHref={HREF.enquiry} />
      </SiteFrame>
    </SaveMarkProvider>
  );
}
