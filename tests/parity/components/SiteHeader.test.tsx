// SiteHeader (components/ui/SiteHeader) against the original's tpl.header, and its products panel against
// tpl.megaMenu, in both languages: the skip link first, the logo link home, the main navigation with the current
// section's 2px rule (aria-current="page"), the search button (disabled while the header names no search drawer), EL /
// EN with their names, the saved-list button with its count, the menu button, and the products panel as a disclosure.
// Two of the template's options are not props of the component, and are compared where they happen:
// - the saved count is the saved list's, read after the page loads, so the server always writes 0 (withUnreadCount);
//   the count after saving is compared in tests/behaviour/site-header.test.tsx;
// - the products panel opens on a click: tpl.header({ expanded: true }) writes its button expanded and the panel
//   hidden, a state the preview completes by a script; the open panel is compared after a click in the same file.
// A view without a products panel makes «Προϊόντα» a link like the others. Only the component gallery draws this
// header; the site's is components/shell/Header. No colour or font literal appears here: npm run verify scans this
// file too.
import { describe, expect, it } from "vitest";
import { ProductsPanel, SiteHeader } from "@/components/ui/SiteHeader";
import {
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  withPlainProductsLink,
  withUnreadCount,
} from "../component-parity.ts";
import { headerState, megaMenuArgs, productsPanel, siteHeaderProps, systemSections } from "@/components/ds-preview/demo/props/site-header";

describe.each(LANGS)("SiteHeader in %s", (lang) => {
  const closed = TEMPLATE_FIXTURES.header(lang).filter(({ args }) => !headerState(args).expanded);

  it.each(closed)("has tpl.header's markup, with the count the server knows: $label", ({ args }) => {
    const react = renderReact(<SiteHeader {...siteHeaderProps(args)} />, { locale: lang });
    expectComponentParity(withUnreadCount(renderTemplate("header", ...args)), react, templateWording(lang));
  });

  it("leaves one fixture, the products panel open, to the click that opens it", () => {
    const open = TEMPLATE_FIXTURES.header(lang).filter(({ args }) => headerState(args).expanded);
    expect(open.map(({ label }) => label)).toEqual(["products panel expanded"]);
  });

  it("writes «Προϊόντα» as a link and renders no products panel when the view gives none, as the site does", () => {
    const system = withPlainProductsLink(renderTemplate("header", { lang, active: "products" }));
    const props = { ...siteHeaderProps([{ lang, active: "products" }]), sections: systemSections(lang, { panel: false }) };
    const react = renderReact(<SiteHeader {...props} />, { locale: lang });
    expectComponentParity(withUnreadCount(system), react, templateWording(lang));
    expect(react).not.toContain("ad-mega");
  });

  it("marks no section current on a page outside the navigation, such as Home", () => {
    const react = renderReact(<SiteHeader {...siteHeaderProps([{ lang }])} />, { locale: lang });
    expect(react).not.toContain('aria-current="page"');
  });
});

describe.each(LANGS)("the products panel in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.megaMenu(lang))("has tpl.megaMenu's markup, closed: $label", ({ args }) => {
    const { id } = megaMenuArgs(args);
    expectTemplateParity("megaMenu", args, <ProductsPanel id={id} hidden {...productsPanel(lang)} />, lang);
  });
});

describe("the header markup helpers", () => {
  it("set the one count to 0 and refuse a header with none", () => {
    expect(withUnreadCount('<span class="ad-count" data-ad-count data-count="2">2</span>')).toBe(
      '<span class="ad-count" data-ad-count="" data-count="0">0</span>',
    );
    expect(() => withUnreadCount('<span class="ad-count"></span>')).toThrow(/one saved count/);
  });

  it("turn the one products button into a link and take out the panel, and refuse a header without them", () => {
    const html =
      '<ul><li><button type="button" class="ad-navlink" aria-expanded="false" aria-controls="mega-1" aria-current="page">' +
      'Προϊόντα<svg></svg></button></li></ul><div class="ad-mega" id="mega-1" hidden></div>';
    expect(withPlainProductsLink(html)).toBe('<ul><li><a class="ad-navlink" href="#" aria-current="page">Προϊόντα</a></li></ul>');
    expect(() => withPlainProductsLink("<ul></ul>")).toThrow(/one products button/);
  });
});
