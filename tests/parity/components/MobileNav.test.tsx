// MobileNav (components/ui/MobileNav) against the original's tpl.mobileNav, in both languages: the drawer (dialog,
// scrim, head with the logo and the close button), the products accordion, the sections as rows, EL / EN shown inside
// the drawer, and one phone link per showroom; open, closed, and the previews' inline form. One site difference is
// made to the original's markup by a named helper: the drawer's logo is size-logo-min wide (128px), where the template
// writes 120px, below the Logo README's smallest digital width. A view may give no accordion; the drawer then lists
// only the sections. The MobileNav preview's two drawers are the template's fixtures. Opening, the accordion and
// Escape are compared in tests/behaviour/mobile-nav.test.tsx. No colour or font literal appears here: npm run verify
// scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { LOGO_MIN_WIDTH } from "@/components/ui/Logo";
import { MobileNav } from "@/components/ui/MobileNav";
import {
  expectComponentParity,
  LANGS,
  renderPreview,
  renderReact,
  renderTemplate,
  SITE_LOGO_STYLE,
  SYSTEM_LOGO_STYLE,
  TEMPLATE_FIXTURES,
  templateWording,
  tokenValue,
  withLogoAtMinimumWidth,
  withoutProductsAccordion,
} from "../component-parity.ts";
import { mobileNavProps } from "@/components/ds-preview/demo/props/mobile-nav";

describe.each(LANGS)("MobileNav in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.mobileNav(lang))("has tpl.mobileNav's markup, its logo at the brand's smallest width: $label", ({ args }) => {
    const react = renderReact(<MobileNav {...mobileNavProps(args)} />, { locale: lang });
    expectComponentParity(withLogoAtMinimumWidth(renderTemplate("mobileNav", ...args)), react, templateWording(lang));
  });

  it("lists only the sections, as flat rows, when the view gives no products accordion, as the site does", () => {
    const options = { lang, open: true, id: "nav-site" };
    const system = withoutProductsAccordion(withLogoAtMinimumWidth(renderTemplate("mobileNav", options)));
    const props = { ...mobileNavProps([options]), products: undefined };
    expectComponentParity(system, renderReact(<MobileNav {...props} />, { locale: lang }), templateWording(lang));
  });
});

describe("the MobileNav preview (Greek, as the previews are written)", () => {
  const drawers = [...JSDOM.fragment(renderPreview("MobileNav")).querySelectorAll(".ad-drawer")];

  it("has the open drawer with its products expanded, and the closed one the menu button opens", () => {
    expect(drawers.map((drawer) => drawer.id)).toEqual(["nav-open", "nav-live2"]);
    const open = mobileNavProps([{ lang: "el", inline: true, open: true, productsOpen: true, id: "nav-open" }]);
    const closed = mobileNavProps([{ lang: "el", inline: true, id: "nav-live2" }]);
    expectComponentParity(withLogoAtMinimumWidth(drawers[0]?.outerHTML ?? ""), renderReact(<MobileNav {...open} />, { locale: "el" }));
    expectComponentParity(withLogoAtMinimumWidth(drawers[1]?.outerHTML ?? ""), renderReact(<MobileNav {...closed} />, { locale: "el" }));
  });
});

describe("the drawer's logo", () => {
  it("is size-logo-min wide, 128px, the Logo README's smallest digital width, where tpl.mobileNav writes 120px", () => {
    expect(tokenValue("size-logo-min")).toBe(`${LOGO_MIN_WIDTH}px`);
    expect(LOGO_MIN_WIDTH).toBeGreaterThan(120);
  });

  it("is changed by the helper only where the template writes its 120px style", () => {
    expect(withLogoAtMinimumWidth(`<div class="ad-drawer__head"><img src="/l.svg" alt="" style="${SYSTEM_LOGO_STYLE}"></div>`)).toBe(
      `<div class="ad-drawer__head"><img src="/l.svg" alt="" style="${SITE_LOGO_STYLE}"></div>`,
    );
    expect(() => withLogoAtMinimumWidth('<div class="ad-drawer__head"><img style="width:128px"></div>')).toThrow(/120px/);
  });

  it("leaves the accordion helper nothing to remove from a list without one", () => {
    expect(() => withoutProductsAccordion('<ul class="ad-navlist"><li><a class="ad-navlist__item" href="#">x</a></li></ul>')).toThrow(
      /accordion/,
    );
  });
});
