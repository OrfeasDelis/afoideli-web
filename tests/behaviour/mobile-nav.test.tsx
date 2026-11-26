// @vitest-environment jsdom
// The mobile navigation's behaviour (components/ui/MobileNav), as the original design package's MobileNav README and
// its accessibility document's keyboard table describe it and its bundle.js does (bindGlobal and openDrawer). The
// «Προϊόντα» accordion opens and closes as the original's toggle does, changing only aria-expanded and hidden. Opened
// from the header's menu button, the drawer moves focus to its first control, the close button, and keeps Tab and
// Shift+Tab inside; the scrim and the close button close it, focus back on the menu button. A section followed closes
// it, since the layout keeps it across client-side navigation; a link opened with a modifier key, and the previews'
// inline form, leave it open. No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { MobileNav, type MobileNavProps } from "@/components/ui/MobileNav";
import { SiteHeader } from "@/components/ui/SiteHeader";
import type { LinkView } from "@/components/ui/types";
import {
  expectComponentParity,
  LANGS,
  MESSAGES,
  mountSystemPage,
  templateWording,
  type Lang,
  type SystemPage,
} from "../parity/component-parity.ts";
import { mobileNavProps } from "@/components/ds-preview/demo/props/mobile-nav";
import { siteHeaderProps } from "@/components/ds-preview/demo/props/site-header";
import { renderClient } from "./render-client.tsx";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

/** Sections whose pages are fragments of this page, so that following one changes only the address's hash. */
const SECTIONS: readonly LinkView[] = [
  { href: "#brands", label: "[Test copy] Brands" },
  { href: "#contact", label: "[Test copy] Contact" },
];

/**
 * The accordion's row, which a click changes. The drawer's other rows are compared on the server: in the browser, a
 * style React sets through the CSSOM reads back normalised («16px 0px 8px» for the template's «16px 0 8px»).
 */
const ACCORDION_ROW = ".ad-navlist > li:first-child";

const systems: SystemPage[] = [];

afterEach(() => {
  cleanup();
  systems.splice(0).forEach((system) => system.close());
  window.history.replaceState(null, "", window.location.pathname);
});

/** The header with its menu button, the page's main content, and the navigation the button opens. */
function renderPage(lang: Lang, navigation: Partial<MobileNavProps> = {}): void {
  renderClient(
    <>
      <SiteHeader {...siteHeaderProps([{ lang, drawerId: "nav" }])} />
      <main id="main">
        <a href="#content">[Test copy] content</a>
      </main>
      <MobileNav {...mobileNavProps([{ lang, id: "nav" }])} links={SECTIONS} {...navigation} />
    </>,
    { locale: lang },
  );
}

function menuButton(lang: Lang): HTMLElement {
  return screen.getByRole("button", { name: MESSAGES[lang].ds.menu });
}

function navigation(): HTMLElement {
  const element = document.getElementById("nav");
  if (element === null) throw new Error("the page has no navigation drawer");
  return element;
}

function closeButton(): HTMLElement {
  const element = navigation().querySelector<HTMLElement>(".ad-drawer__head .ad-iconbtn");
  if (element === null) throw new Error("the navigation has no close button");
  return element;
}

describe.each(LANGS)("the products accordion in %s", (lang) => {
  it("opens and closes as the original design package's toggle does, changing only aria-expanded and hidden", async () => {
    const user = userEvent.setup();
    const options = { lang, inline: true, open: true, id: "nav-accordion" };
    renderClient(<MobileNav {...mobileNavProps([options])} />, { locale: lang });
    const system = mountSystemPage(lang, (render) => render("mobileNav", options));
    systems.push(system);
    const drawer = screen.getByRole("dialog");
    const row = drawer.querySelector(ACCORDION_ROW);
    const watch = watchAttributes(drawer);
    for (let click = 0; click < 2; click += 1) {
      await user.click(screen.getByRole("button", { name: MESSAGES[lang].ds.products }));
      system.click(".ad-navlist__item[aria-controls]");
      expectComponentParity(system.markup(ACCORDION_ROW), row?.outerHTML ?? "", templateWording(lang));
    }
    // Nothing else in the drawer changed: its markup before any click is tests/parity/components/MobileNav.test.tsx's.
    expect(watch.changed()).toEqual(["aria-expanded", "hidden"]);
    expect(watch.changed().every(isStateAttribute)).toBe(true);
  });
});

describe.each(LANGS)("the navigation opened from the menu button in %s", (lang) => {
  it("moves focus to its first control, the close button, and keeps Tab and Shift+Tab inside", async () => {
    const user = userEvent.setup();
    renderPage(lang);
    await user.click(menuButton(lang));
    expect(navigation()).not.toHaveAttribute("hidden");
    expect(closeButton()).toHaveFocus();
    const phones = [...navigation().querySelectorAll<HTMLElement>(".ad-contactlist a")];
    await user.tab({ shift: true });
    expect(phones.at(-1)).toHaveFocus();
    await user.tab();
    expect(closeButton()).toHaveFocus();
  });

  it.each(["the scrim", "the close button"] as const)("closes on %s, focus back on the menu button", async (closer) => {
    const user = userEvent.setup();
    renderPage(lang);
    await user.click(menuButton(lang));
    const target = closer === "the scrim" ? navigation().querySelector(".ad-drawer__scrim") : closeButton();
    if (target === null) throw new Error(`the navigation has no ${closer}`);
    fireEvent.click(target);
    expect(navigation()).toHaveAttribute("hidden");
    expect(menuButton(lang)).toHaveAttribute("aria-expanded", "false");
    expect(menuButton(lang)).toHaveFocus();
  });

  it("closes when a section is followed, focus back on the menu button", async () => {
    const user = userEvent.setup();
    renderPage(lang);
    await user.click(menuButton(lang));
    await user.click(screen.getByRole("link", { name: "[Test copy] Contact" }));
    expect(window.location.hash).toBe("#contact");
    expect(navigation()).toHaveAttribute("hidden");
    expect(menuButton(lang)).toHaveFocus();
  });

  it("stays open when a link is opened with a modifier key, which opens it elsewhere", async () => {
    const user = userEvent.setup();
    renderPage(lang);
    await user.click(menuButton(lang));
    fireEvent.click(screen.getByRole("link", { name: "[Test copy] Brands" }), { ctrlKey: true });
    expect(navigation()).not.toHaveAttribute("hidden");
  });
});

describe("the navigation's preview form", () => {
  it("stays open when a link is followed, as the original design package's previews do", async () => {
    const user = userEvent.setup();
    renderClient(<MobileNav {...mobileNavProps([{ lang: "el", id: "nav", inline: true, open: true }])} links={SECTIONS} />);
    await user.click(screen.getByRole("link", { name: "[Test copy] Brands" }));
    expect(navigation()).not.toHaveAttribute("hidden");
  });
});
