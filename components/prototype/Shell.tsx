// The prototype's frame around every page: the Floor + Bath header and menu panel, the sitemap footer, and the saved list's
// drawer (round 13, task 1; the system's _ds_nav.js, ported in components/floor-bath). The menu's categories, library and
// showrooms, and the footer's columns, come from the site's navigation lists and the content records through @/lib/content;
// the search index holds the brands, collections and products the content layer serves at this stage, and in the review
// stage the demo's pages before them (round 17, R-12); since wave 8 the page carries only its address, and the search
// fields load it when first used (RD-02). Everything is in the page's language: its words from messages, its
// addresses from nav.ts. The old header, footer, mobile navigation and search drawer
// stay in components/ds for the design-system preview.
import { getTranslations } from "next-intl/server";
import type { ReactElement, ReactNode } from "react";
import { EnquirySiteProvider } from "@/components/ds/EnquiryForm";
import { SaveMarkProvider } from "@/components/ds/SaveButton";
import { Shortlist } from "@/components/ds/Shortlist";
import { Footer } from "@/components/floor-bath/Footer";
import { getPage, getSite, listShowrooms } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { enquirySite, privacyLink } from "./enquiry-live";
import { frameCatalogue } from "./frame-data";
import { FrameNav } from "./FrameNav";
import { categoryNavLinks, pageHref, productsPanelColumns, spaceHref } from "./nav";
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
  // Round 17 (D-07): the menu leaves out a sub-category that holds nothing.
  // The demo's results lead to its pages, in the review stage only; the content layer's records follow, in the page's
  // language, each page once, so a new record is found with no code and a hidden one is not (site-search.ts).
  // Wave 8 (CD-01): both are the frame's catalogue, computed once per server process, not on every page (frame-data.ts).
  const [site, showrooms, frame, privacyPage] = await Promise.all([getSite(locale), listShowrooms(locale), frameCatalogue(locale), getPage(locale, "privacy")]);
  // The Privacy page, once it holds the owner's notice: linked from the footer and from every form's consent line (R-35).
  const privacy = privacyLink(privacyPage, ds("privacy"));
  const labels: ShellLabels = {
    allProducts: ds("allProducts"),
    allCollections: nav("allCollections"),
    collections: nav("collections"),
    brands: ds("brands"),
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

  return (
    <SaveMarkProvider mark="plus">
      {/* SiteFrame renders div.site-frame, which scopes the prototype's own styles of the system's controls (styles/site.css); it draws no box. */}
      <SiteFrame>
        <a className="ad-skip" href="#main">
          {header("skipLink")}
        </a>
        <FrameNav homeHref={pageHref("home", locale)} listId={LIST_ID} menu={menuData(labels, productsPanelColumns(locale, frame.shown), spaceLinks, rooms, locale)} search={{ index: frame.searchIndexHref, results: pageHref("search", locale) }} />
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
