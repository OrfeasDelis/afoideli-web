// The frame around every page of the site: the skip link, the header and its menu panel (FrameNav), the footer and the
// saved list's drawer, from components/shell and components/ui, with the save mark every save button draws and what
// every enquiry form on the page needs from the site (the showrooms' phones, the email, the consent line). The menu's
// categories, library and showrooms, and the footer's columns, come from the site's navigation lists and the content
// records through @/lib/content. The search fields receive only the address of the search document, which they load
// when first used. Everything is in the page's language: its words from messages, its addresses from nav.ts.
// components/ui's own header, footer, mobile navigation and search (SiteHeader, Footer, MobileNav, Search) are drawn
// only by the gallery (/ds-preview).
import { getTranslations } from "next-intl/server";
import type { ReactElement, ReactNode } from "react";
import { EnquirySiteProvider } from "@/components/ui/EnquiryForm";
import { SaveMarkProvider } from "@/components/ui/SaveButton";
import { Shortlist } from "@/components/ui/Shortlist";
import { Footer } from "@/components/shell/Footer";
import { getPage, getSite, listShowrooms } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { enquirySite, privacyLink } from "./enquiry-live";
import { frameCatalogue } from "./frame-data";
import { FrameNav } from "./FrameNav";
import { categoryNavLinks, pageHref, productsPanelColumns, spaceHref } from "./nav";
import { footerColumns, menuData, type ShellLabels } from "./shell-data";
import { spaceLabel, SPACES } from "./spaces";

const LIST_ID = "list-drawer";

export async function PageFrame({ locale, children }: { readonly locale: Locale; readonly children: ReactNode }): Promise<ReactElement> {
  const ds = await getTranslations({ locale, namespace: "ds" });
  const nav = await getTranslations({ locale, namespace: "site.nav" });
  const shell = await getTranslations({ locale, namespace: "site.shell" });
  const header = await getTranslations({ locale, namespace: "tpl.header" });
  const spaces = await getTranslations({ locale, namespace: "site.spaces" });
  // The menu leaves out a sub-category that holds nothing (frame.shown). The search document lists the demo's pages
  // first, at the review stage only, then the records the content layer serves, in the page's language, each page once,
  // so a new record is found with no code and a hidden one is not (site-search.ts). Both come from the frame's
  // catalogue, computed once per server process and language rather than on every page (frame-data.ts).
  const [site, showrooms, frame, privacyPage] = await Promise.all([getSite(locale), listShowrooms(locale), frameCatalogue(locale), getPage(locale, "privacy")]);
  // The Privacy page, once it holds the owner's notice: linked from the footer and from every form's consent line.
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
    </SaveMarkProvider>
  );
}
