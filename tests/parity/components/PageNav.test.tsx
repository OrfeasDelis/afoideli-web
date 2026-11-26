// PageNav (components/ui/PageNav) against the original's tpl.pageNav, in both languages: the proof collection page's
// index, then indexes like the site's pages give (the collection's range, products and files; the product's finishes,
// formats, specifications and files), a long Greek label and a single entry. The template also sets the row's top
// margin inline, which the site carries on .site-pagenav, so the comparison takes that style off (site-markup.ts). No
// colour or font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { PageNav } from "@/components/ui/PageNav";
import {
  declarations,
  expectComponentParity,
  LANGS,
  PAGE_NAV_SPACING,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  tokenValue,
  withoutPageSpacing,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { pageNavProps } from "../props/page-nav.ts";

function stress(lang: Lang): readonly TemplateCall[] {
  const en = lang === "en";
  return [
    {
      label: "the collection page's index: range, products, files",
      args: [[["#range", en ? "Range" : "Γκάμα"], ["#products", en ? "Products" : "Προϊόντα"], ["#files", en ? "Files" : "Αρχεία"]], lang],
    },
    {
      label: "the product page's index: finishes, formats, specifications, files",
      args: [
        [
          ["#finishes", en ? "Finishes" : "Φινιρίσματα"],
          ["#formats", en ? "Formats" : "Διαστάσεις"],
          ["#specifications", en ? "Specifications" : "Προδιαγραφές"],
          ["#files", en ? "Files" : "Αρχεία"],
        ],
        lang,
      ],
    },
    {
      label: "a long Greek label that wraps",
      args: [[["#decors", "Διακοσμητικά, ψηφιδωτά και ειδικά τεμάχια της σειράς"], ["#files", "Αρχεία"]], lang],
    },
    { label: "a single entry", args: [[["#files", en ? "Files" : "Αρχεία"]], lang] },
  ];
}

describe.each(LANGS)("PageNav in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.pageNav(lang), ...stress(lang)])("has tpl.pageNav's markup: $label", ({ args }) => {
    const system = withoutPageSpacing(renderTemplate("pageNav", ...args), PAGE_NAV_SPACING);
    expectComponentParity(system, renderReact(<PageNav {...pageNavProps(args)} />, { locale: lang }), templateWording(lang));
  });
});

describe("the page index's spacing", () => {
  it("is space-6, the token .site-pagenav carries in place of the template's inline margin (M-11)", () => {
    const declared = declarations(PAGE_NAV_SPACING.style);
    expect(declared.map(({ property }) => property)).toEqual(Object.keys(PAGE_NAV_SPACING.tokens));
    for (const { property, value } of declared) expect(tokenValue(PAGE_NAV_SPACING.tokens[property]), property).toBe(value);
  });

  it("goes on the row as the page's class: the row writes no inline style of its own", () => {
    const html = renderReact(<PageNav items={[{ href: "#files", label: "Αρχεία" }]} className="site-pagenav" />, { locale: "el" });
    const row = JSDOM.fragment(html).firstElementChild;
    expect(row?.className).toBe("ad-pagenav site-pagenav");
    expect(row?.hasAttribute("style")).toBe(false);
  });
});
