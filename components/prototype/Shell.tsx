// The prototype's frame around every page: the Floor + Bath header and menu panel, the sitemap footer, and the saved list's
// drawer (round 13, task 1; the system's _ds_nav.js, ported in components/floor-bath). The menu's categories, library and
// showrooms, and the footer's columns, come from the site's navigation lists and the seed content through @/lib/content; the
// search index is the demo dataset's, with every result leading to a prototype page. Everything is in the page's language
// (round 17): its words from messages, its addresses from nav.ts. The old header, footer, mobile navigation and search drawer
// stay in components/ds for the design-system preview.
import { getTranslations } from "next-intl/server";
import type { ReactElement, ReactNode } from "react";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { EnquirySiteProvider } from "@/components/ds/EnquiryForm";
import { SaveMarkProvider } from "@/components/ds/SaveButton";
import { Shortlist } from "@/components/ds/Shortlist";
import { Footer } from "@/components/floor-bath/Footer";
import { getPage, getSearchIndex, getSite, listShowrooms } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { enquirySite, privacyLink } from "./enquiry-live";
import { FrameNav } from "./FrameNav";
import { categoryNavLinks, pageHref, productsPanelColumns, searchHref, spaceHref } from "./nav";
import { mergeSearchIndex } from "./search-index";
import { footerColumns, menuData, type ShellLabels } from "./shell-data";
import { SiteFrame } from "./SiteFrame";
import { spaceLabel, SPACES } from "./spaces";

const LIST_ID = "list-drawer";

export async function Shell({ locale, children }: { readonly locale: Locale; readonly children: ReactNode }): Promise<ReactElement> {
  const ds = await getTranslations({ locale, namespace: "ds" });
  const nav = await getTranslations({ locale, namespace: "site.nav" });
  const shell = await getTranslations({ locale, namespace: "site.shell" });
  const header = await getTranslations({ locale, namespace: "tpl.header" });
  const spaces = await getTranslations({ locale, namespace: "site.spaces" });
  const [site, showrooms, records, privacyPage] = await Promise.all([getSite(locale), listShowrooms(locale), getSearchIndex(locale), getPage(locale, "privacy")]);
  // The Privacy page, once it holds the owner's notice: linked from the footer and from every form's consent line (R-35).
  const privacy = privacyLink(privacyPage, ds("privacy"));
  const labels: ShellLabels = {
    allProducts: ds("allProducts"),
    allCollections: nav("allCollections"),
    collections: nav("collections"),
    brands: ds("brands"),
    moodboard: ds("moodboard"),
    showrooms: ds("showrooms"),
    contact: ds("contact"),
    library: shell("library"),
    spaces: nav("spaces"),
    startEnquiry: shell("startEnquiry"),
    products: shell("footerProducts"),
    visit: shell("footerVisit"),
    planVisit: shell("planVisit"),
    contactLink: shell("contactLink"),
    credits: nav("credits"),
  };
  const rooms = showrooms.items.map((room) => ({ id: room.id, name: room.name, address: room.address }));
  const spaceLinks = SPACES.map((space) => ({ href: spaceHref(space.id, locale), label: spaceLabel(space, spaces) }));
  // A result whose page the prototype has not built is left out: none leads to the shared page. Round 17: the content
  // layer's records follow, in the page's language, each page once, so a new record is found with no code.
  const demoIndex = demoSearchIndex(locale).flatMap((entry) => {
    const href = searchHref(entry.name, locale);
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
        <FrameNav homeHref={pageHref("home", locale)} listId={LIST_ID} menu={menuData(labels, productsPanelColumns(locale), spaceLinks, rooms, locale)} searchIndex={index} />
        <EnquirySiteProvider value={enquirySite(site, showrooms.items, privacy)}>{children}</EnquirySiteProvider>
        <Footer
          columns={footerColumns(labels, categoryNavLinks(locale), rooms, site.company.web, locale, privacy)}
          year={new Date().getFullYear()}
          company={site.company.name}
        />
        <Shortlist id={LIST_ID} enquiryHref={pageHref("enquiry", locale)} />
      </SiteFrame>
    </SaveMarkProvider>
  );
}
