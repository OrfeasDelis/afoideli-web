// The search panel and the search drawer (components/ui/Search) against the original's tpl.searchPanel and
// tpl.searchDrawer, in both languages, as a page shows them once the original's search behaviour has run (bindSearch
// fills the results when the field holds a query): the same field, results, groups, underlined match and polite
// count. Both sides search the same data, the original's index on the groups the site has (brands, collections,
// products: tests/components/search/system-search.ts). The site's differences are made to the original's markup by
// named helpers (site-markup.ts): no placeholder and no hint until the owner confirms them, and thumbnails through
// next/image. The Search preview's brand and no-result cells are compared too; its «πετρα» cell also finds a
// category, which the site's index never holds, and its loading cell is for a remote search, which the site does not
// have. Typing, keys and Escape are compared in tests/behaviour/search.test.tsx. No colour or font literal appears
// here: npm run verify scans this file too.
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import * as z from "zod";
import { SEARCH_THUMBNAIL_SIZE, SearchDrawer, SearchPanel } from "@/components/ui/Search";
import { mountSystemSearch, siteSearchIndex } from "../../components/search/system-search.ts";
import { BUNDLE_CSS } from "../attributes.ts";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  previewCell,
  previewCells,
  renderPreview,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  siteSearchMarkup,
  templateWording,
  withoutHint,
  withoutPlaceholder,
  withSingularCount,
  withSizedThumbnails,
  type Lang,
  type SystemRender,
} from "../component-parity.ts";
import { ADVISER_HREF, searchDrawerProps, searchPanelProps } from "@/components/ds-preview/demo/props/search";

const QueryOption = z.tuple([z.object({ query: z.string().optional() })]);

/** The template's options object, which the original's own window renders. */
function optionsOf(args: readonly unknown[]): object {
  const [options] = args;
  if (typeof options !== "object" || options === null) throw new Error("The fixture gives the template no options");
  return options;
}

/** Whether the fixture's field holds a query, so that the original's search shows results rather than its hint. */
function hasQuery(args: readonly unknown[]): boolean {
  return (QueryOption.parse(args)[0].query ?? "").trim() !== "";
}

/** The original's markup once bindSearch has run on it, as a page shows it. */
function systemOnPage(lang: Lang, markup: (render: SystemRender) => string, read: "panel" | "html"): string {
  const page = mountSystemSearch(lang, markup);
  try {
    return read === "panel" ? page.panel() : page.html();
  } finally {
    page.close();
  }
}

/** The value a preview cell's field shows. */
function queryOf(html: string): string {
  return JSDOM.fragment(html).querySelector(".ad-search__input")?.getAttribute("value") ?? "";
}

describe.each(LANGS)("SearchPanel in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.searchPanel(lang))("has the original design package's markup once its search has run: $label", ({ args }) => {
    const system = systemOnPage(lang, (render) => render("searchPanel", optionsOf(args)), "panel");
    const react = renderReact(<SearchPanel {...searchPanelProps(args)} />, { locale: lang });
    expectComponentParity(siteSearchMarkup(system, lang, { hint: !hasQuery(args) }), react, templateWording(lang));
  });

  it("starts with tpl.searchPanel's own markup for an empty field, before any behaviour runs", () => {
    const args = fixtureArgs("searchPanel", lang, "empty query, focused on opening");
    const react = renderReact(<SearchPanel {...searchPanelProps(args)} />, { locale: lang });
    expectComponentParity(withoutPlaceholder(renderTemplate("searchPanel", ...args), lang), react, templateWording(lang));
  });
});

describe.each(LANGS)("SearchDrawer in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.searchDrawer(lang))("has the original design package's markup once its search has run: $label", ({ args }) => {
    const system = systemOnPage(lang, (render) => render("searchDrawer", optionsOf(args)), "html");
    const react = renderReact(<SearchDrawer {...searchDrawerProps(args)} />, { locale: lang });
    expectComponentParity(siteSearchMarkup(system, lang, { hint: !hasQuery(args) }), react, templateWording(lang));
  });
});

describe("the Search preview (Greek, as the previews are written)", () => {
  const cells = previewCells("Search");

  it.each(["Brand query: collections, models, brand", "No results: say so, suggest a next step"])("has the cell «%s»", (label) => {
    const cell = previewCell(cells, label);
    const element = <SearchPanel index={siteSearchIndex("el")} adviserHref={ADVISER_HREF} defaultQuery={queryOf(cell.html)} />;
    expectComponentParity(siteSearchMarkup(cell.html, "el", { hint: false }), renderReact(element, { locale: "el" }), templateWording("el"));
  });

  it("has the empty field, without the hint the original design package writes under it", () => {
    const panels = [...JSDOM.fragment(renderPreview("Search")).querySelectorAll(".ad-search")];
    const empty = panels.at(-1)?.outerHTML ?? "";
    expect(queryOf(empty)).toBe("");
    const element = <SearchPanel index={siteSearchIndex("el")} adviserHref={ADVISER_HREF} />;
    expectComponentParity(siteSearchMarkup(empty, "el", { hint: true }), renderReact(element, { locale: "el" }), templateWording("el"));
  });
});

describe("the thumbnail", () => {
  it("is drawn 48 × 48 by the original design package's bundle.css, the size SearchPanel gives next/image", () => {
    const rule = readFileSync(BUNDLE_CSS, "utf8")
      .split("\n")
      .find((line) => line.startsWith(".ad-search__thumb {"));
    expect(rule).toContain(`width: ${SEARCH_THUMBNAIL_SIZE}px; height: ${SEARCH_THUMBNAIL_SIZE}px;`);
  });
});

describe("the search markup helpers", () => {
  const field = (placeholder: string): string =>
    `<div class="ad-search"><input class="ad-search__input" placeholder="${placeholder}"><div class="ad-search__results"></div></div>`;

  it("take out exactly the original design package's placeholder", () => {
    expect(withoutPlaceholder(field("π.χ. Pierre Vive, νιπτήρας, Kronos"), "el")).toBe(
      '<div class="ad-search"><input class="ad-search__input"><div class="ad-search__results"></div></div>',
    );
    expect(() => withoutPlaceholder(field("[test] another"), "el")).toThrow(/placeholder/);
  });

  it("take out exactly the original design package's hint, and only when the results hold nothing else", () => {
    const hint = `<p class="ad-search__status">Δοκιμάστε συλλογή, brand ή είδος: Pierre Vive, Kronos, νιπτήρας.</p>`;
    expect(withoutHint(`<div class="ad-search__results">${hint}</div>`, "el")).toBe('<div class="ad-search__results"></div>');
    expect(() => withoutHint('<div class="ad-search__results"><p class="ad-search__status">[test]</p></div>', "el")).toThrow(/hint/);
    expect(() => withoutHint(`<div class="ad-search__results">${hint}<p></p></div>`, "el")).toThrow(/only the system's hint/);
  });

  it("announce one result in the singular, leave every other status as the original design package writes it, and refuse a panel without one", () => {
    const panel = (status: string): string => `<div class="ad-search"><p class="ad-sr" role="status" aria-live="polite">${status}</p></div>`;
    expect(withSingularCount(panel("1 αποτελέσματα"), "el")).toBe(panel("1 αποτέλεσμα"));
    expect(withSingularCount(panel("1 results"), "en")).toBe(panel("1 result"));
    expect(withSingularCount(panel("12 αποτελέσματα"), "el")).toBe(panel("12 αποτελέσματα"));
    expect(withSingularCount(panel(""), "el")).toBe(panel(""));
    expect(() => withSingularCount('<div class="ad-search"></div>', "el")).toThrow(/one search status line/);
  });

  it("give a thumbnail next/image's size and loading, and refuse one that has its own", () => {
    const thumbnail = "img.ad-search__thumb";
    expect(withSizedThumbnails('<img class="ad-search__thumb" src="/a.webp" alt="">', thumbnail, SEARCH_THUMBNAIL_SIZE)).toBe(
      `<img class="ad-search__thumb" src="/a.webp" alt="" width="${SEARCH_THUMBNAIL_SIZE}" height="${SEARCH_THUMBNAIL_SIZE}" loading="lazy">`,
    );
    expect(() => withSizedThumbnails('<img class="ad-search__thumb" width="10">', thumbnail, SEARCH_THUMBNAIL_SIZE)).toThrow(/already/);
  });
});
