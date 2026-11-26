// @vitest-environment jsdom
// The header's behaviour (components/ui/SiteHeader), as the original design package's SiteHeader README and its
// accessibility document's keyboard table describe it and its bundle.js does (bindGlobal). The skip link is the first
// focusable element and Tab reaches every section and tool in order. The menu, search and saved-list buttons open the
// drawers they name by id, as the original's data-ad-open-drawer does: the menu button marks itself expanded while its
// navigation is open and gets focus back when it closes; the search drawer opens with focus in its field; the saved
// list's drawer opens from its button, whose count follows the saved list, and shows what the list holds. The products
// panel, which the site does not render, opens and closes on its button as the original's toggle does, matches the
// original SiteHeader preview's open header, and closes on Escape, focus back on «Προϊόντα», or on a click outside.
// State changes are aria-*, hidden, data-count and the page lock's inert. No colour or font literal appears here: npm
// run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JSDOM } from "jsdom";
import { afterEach, describe, expect, it } from "vitest";
import { savedList, toastStore, type SavedItem } from "@/components/ui/behaviour";
import { MobileNav } from "@/components/ui/MobileNav";
import { SearchDrawer } from "@/components/ui/Search";
import { Shortlist } from "@/components/ui/Shortlist";
import { SiteHeader, type SiteHeaderProps } from "@/components/ui/SiteHeader";
import { siteSearchIndex } from "../components/search/system-search.ts";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  mountSystemPage,
  renderPreview,
  renderTemplate,
  templateWording,
  type Lang,
  type SystemMarkup,
  type SystemPage,
} from "../parity/component-parity.ts";
import { mobileNavProps } from "@/components/ds-preview/demo/props/mobile-nav";
import { ADVISER_HREF } from "@/components/ds-preview/demo/props/search";
import { siteHeaderProps, systemSections } from "@/components/ds-preview/demo/props/site-header";
import { renderClient } from "./render-client.tsx";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

/** The drawers' ids on the test page, as the layout would name them. */
const IDS = { drawerId: "nav", searchId: "search", listId: "list" } as const;
/** «Αίτημα για τις επιλογές» leads to a form on the test's own page. */
const ENQUIRY_HREF = "#enquiry";

const ITEMS: readonly SavedItem[] = [
  { id: "kore", kind: "collection", name: "Kore", brand: "Kronos", href: "/collections/kore" },
  { id: "highline", kind: "model", name: "Dave Cabinet Highline", brand: "Kronos", href: "/products/highline" },
];

const systems: SystemPage[] = [];

/** The original's header and navigation with their behaviour, closed after the test. */
function systemChrome(lang: Lang, markup: SystemMarkup): SystemPage {
  const system = mountSystemPage(lang, markup);
  systems.push(system);
  return system;
}

afterEach(() => {
  cleanup();
  act(() => {
    for (const item of savedList.getSnapshot()) savedList.remove(item.id);
    toastStore.hide();
  });
  window.localStorage.clear();
  systems.splice(0).forEach((system) => system.close());
});

/** A page as the layout composes it: the header, the page's main content, then the drawers the header opens. */
function renderPage(lang: Lang, header: Partial<SiteHeaderProps> = {}): void {
  const props: SiteHeaderProps = { ...siteHeaderProps([{ lang, active: "brands", ...IDS }]), sections: systemSections(lang, { panel: false }), ...header };
  renderClient(
    <>
      <SiteHeader {...props} />
      <main id="main">
        <a href="#content">[Test copy] content</a>
      </main>
      <MobileNav {...mobileNavProps([{ lang, id: IDS.drawerId }])} />
      <SearchDrawer id={IDS.searchId} index={siteSearchIndex(lang)} adviserHref={ADVISER_HREF} />
      <Shortlist id={IDS.listId} enquiryHref={ENQUIRY_HREF} />
    </>,
    { locale: lang },
  );
}

function header(): HTMLElement {
  return screen.getByRole("banner");
}

function button(name: string): HTMLElement {
  return screen.getByRole("button", { name });
}

describe("the header's keyboard order", () => {
  it("puts the skip link first, leading to #main, then the logo, every section and every tool", async () => {
    const user = userEvent.setup();
    const { ds, tpl } = MESSAGES.el;
    renderClient(<SiteHeader {...siteHeaderProps([{ lang: "el", ...IDS }])} />);
    const stops: string[] = [];
    for (let stop = 0; stop < 12; stop += 1) {
      await user.tab();
      stops.push(document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? "");
    }
    expect(screen.getByRole("link", { name: tpl.header.skipLink })).toHaveAttribute("href", "#main");
    expect(stops).toEqual([
      tpl.header.skipLink,
      tpl.header.logoLabel,
      ds.company,
      ds.products,
      ds.brands,
      ds.moodboard,
      ds.contact,
      ds.search,
      tpl.header.langNameEl,
      tpl.header.langNameEn,
      ds.shortlist,
      ds.menu,
    ]);
  });
});

describe.each(LANGS)("the menu button in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("opens the navigation it names and marks itself expanded, as the original design package's click does, with focus moved inside", async () => {
    const user = userEvent.setup();
    renderPage(lang);
    const menu = button(ds.menu);
    const watch = watchAttributes(header());
    await user.click(menu);
    const navigation = screen.getByRole("dialog", { name: ds.menu });
    expect(navigation).not.toHaveAttribute("hidden");
    expect(navigation.querySelector(".ad-drawer__head .ad-iconbtn")).toHaveFocus();
    const system = systemChrome(lang, (render) => render("header", { lang, drawerId: "nav-system" }) + render("mobileNav", { lang, id: "nav-system" }));
    system.click(".ad-header__menu");
    expectComponentParity(system.markup(".ad-header__menu"), menu.outerHTML, templateWording(lang));
    // The header is the page behind the drawer: inert while it is open (components/ui/behaviour/page-lock.ts).
    expect(header()).toHaveAttribute("inert");
    expect(watch.changed()).toEqual(["aria-expanded", "inert"]);
  });

  it("gets focus back, and aria-expanded false, when Escape closes the navigation", async () => {
    const user = userEvent.setup();
    renderPage(lang);
    const menu = button(ds.menu);
    await user.click(menu);
    await user.keyboard("{Escape}");
    expect(document.getElementById(IDS.drawerId)).toHaveAttribute("hidden");
    expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveFocus();
    expect(header()).not.toHaveAttribute("inert");
  });
});

describe.each(LANGS)("the search and saved-list buttons in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("open the search drawer they name, with focus in its field", async () => {
    const user = userEvent.setup();
    renderPage(lang);
    await user.click(button(ds.search));
    expect(screen.getByRole("dialog", { name: ds.search })).not.toHaveAttribute("hidden");
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("leave the search button disabled when the header names no search drawer, as tpl.header writes it", () => {
    renderClient(<SiteHeader {...siteHeaderProps([{ lang }])} />, { locale: lang });
    expect(button(ds.search)).toBeDisabled();
  });

  it("open the saved list's drawer they name, which lists what is saved, and get focus back when it closes", async () => {
    const user = userEvent.setup();
    renderPage(lang);
    act(() => ITEMS.forEach((item) => savedList.add(item)));
    const opener = button(ds.shortlist);
    await user.click(opener);
    const list = screen.getByRole("dialog", { name: ds.shortlist });
    expect(list).toHaveAttribute("id", IDS.listId);
    expect(list).not.toHaveAttribute("hidden");
    expect(list.querySelectorAll(".ad-shortlist__item")).toHaveLength(ITEMS.length);
    expect(header()).toHaveAttribute("inert");
    await user.keyboard("{Escape}");
    expect(list).toHaveAttribute("hidden");
    expect(opener).toHaveFocus();
  });

  it("show the saved list's count on the saved-list button, as tpl.header writes two saved", () => {
    const args = fixtureArgs("header", lang, "products current, two saved");
    renderClient(<SiteHeader {...siteHeaderProps(args)} />, { locale: lang });
    const watch = watchAttributes(header());
    act(() => ITEMS.forEach((item) => savedList.add(item)));
    expectComponentParity(renderTemplate("header", ...args), header().outerHTML, templateWording(lang));
    expect(watch.changed()).toEqual(["data-count"]);
  });
});

describe.each(LANGS)("the products panel in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("opens and closes on its button as the original design package's toggle does, changing only aria-expanded and hidden", async () => {
    const user = userEvent.setup();
    renderClient(<SiteHeader {...siteHeaderProps([{ lang, active: "products" }])} />, { locale: lang });
    const system = systemChrome(lang, (render) => render("header", { lang, active: "products" }));
    const watch = watchAttributes(header());
    for (let click = 0; click < 2; click += 1) {
      await user.click(button(ds.products));
      system.click("button.ad-navlink");
      expectComponentParity(system.markup("header"), header().outerHTML, templateWording(lang));
    }
    expect(watch.changed()).toEqual(["aria-expanded", "hidden"]);
    expect(watch.changed().every(isStateAttribute)).toBe(true);
  });

  it("closes on Escape with focus back on its button, and on a click outside", async () => {
    const user = userEvent.setup();
    renderClient(<SiteHeader {...siteHeaderProps([{ lang, active: "products" }])} />, { locale: lang });
    const products = button(ds.products);
    const panel = document.getElementById(products.getAttribute("aria-controls") ?? "");
    await user.click(products);
    expect(panel).not.toHaveAttribute("hidden");
    await user.keyboard("{Escape}");
    expect(panel).toHaveAttribute("hidden");
    expect(products).toHaveAttribute("aria-expanded", "false");
    expect(products).toHaveFocus();
    await user.click(products);
    await user.click(document.body);
    expect(panel).toHaveAttribute("hidden");
  });
});

describe("the SiteHeader preview (Greek, as the previews are written)", () => {
  it("has the open products panel, with two saved, as a click and the saved list give it", async () => {
    const user = userEvent.setup();
    renderClient(<SiteHeader {...siteHeaderProps([{ lang: "el", active: "products" }])} />);
    act(() => ITEMS.forEach((item) => savedList.add(item)));
    await user.click(button(MESSAGES.el.ds.products));
    const headers = [...JSDOM.fragment(renderPreview("SiteHeader")).querySelectorAll("header.ad-header")];
    expect(headers).toHaveLength(4);
    expectComponentParity(headers[1]?.outerHTML ?? "", header().outerHTML, templateWording("el"));
  });
});
