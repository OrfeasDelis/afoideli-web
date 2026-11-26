// FilterBar's first markup (components/ui/FilterBar), as the server renders it and hydration finds it, against the
// original design package's in both languages. The original's filters are bindFilters' behaviour over tpl.filterBar's
// markup, and bindFilters writes the result count, each option's count, the numbers on «Εμφάνιση» and the hidden clear
// buttons as the page loads: a visitor never sees the template without them. The server knows the listing, so
// FilterBar writes them at once, and the reference is the original's listing after AfoiDeli.init
// (tests/parity/props/filter-bar.ts), which is proven here to be the FilterBar preview's own listing in Greek.
// FilterBar renders the listing's parts in the original's order: the bar, the list head, the sheet, the grid of the
// cards it is given, the empty state. Two site differences, each named where it is made: the empty state has no
// paragraph until the owner confirms the original's text, and a facet is offered only when the listing holds two of
// its values, as the content rules ask, where tpl.filterBar renders whatever facets it is given. Its behaviour is
// compared in tests/behaviour/filter-bar.test.tsx. No colour or font literal appears here: npm run verify scans this
// file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { FilterBar, type FilterBarProps, type FilterFacet } from "@/components/ui/FilterBar";
import {
  byId,
  demo,
  expectComponentParity,
  LANGS,
  MESSAGES,
  renderPreview,
  renderReact,
  TEMPLATE_FIXTURES,
  templateWording,
  withoutUnconfirmedEmptyBody,
  type Lang,
} from "../component-parity.ts";
import { demoFacets, facetsOf, filterBarConfig, filterBarProps, listingProps } from "@/components/ds-preview/demo/props/filter-bar";
import { mountedListing, tick, withoutPreviewColumns, type ListingOptions, type SystemAction } from "../props/filter-bar.ts";

/** FilterBar's markup in lang, as the server renders it. */
function render(props: FilterBarProps, lang: Lang): string {
  return renderReact(<FilterBar {...props} />, { locale: lang });
}

/** The markup of the one part the selector finds. */
const part =
  (selector: string) =>
  (root: ParentNode): string =>
    root.querySelector(selector)?.outerHTML ?? "";

describe.each(LANGS)("FilterBar in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.filterBar(lang))("has the original design package's listing as the page loads: $label", ({ args }) => {
    const { inlineSheet, sheetOpen } = filterBarConfig(args);
    const system = mountedListing(lang, { inlineSheet, sheetOpen });
    expectComponentParity(withoutUnconfirmedEmptyBody(system, lang), render(filterBarProps(args), lang), templateWording(lang));
  });

  it.each(TEMPLATE_FIXTURES.filterSheet(lang))("holds tpl.filterSheet's sheet with its counts written: $label", ({ args }) => {
    const { facets, inlineSheet, sheetOpen } = filterBarConfig(args);
    // The fixtures name their sheet ("sheet-open"). It is given an id of the original's generated form instead, because
    // FilterBar's sheet has a generated one and generated ids compare by what they link (markup.ts).
    const system = mountedListing(lang, { facets, inlineSheet, sheetOpen, sheetOnly: "sheet-1" }, [], part(".ad-drawer"));
    const react = part(".ad-drawer")(JSDOM.fragment(render({ ...listingProps(lang, facetsOf(facets)), inlineSheet, sheetOpen }, lang)));
    expect(react).not.toBe("");
    expectComponentParity(system, react, templateWording(lang));
  });

  it("offers only the facets of which the listing holds two values or more, as the original design package shows those alone", () => {
    // Pierre Vive, Kore and Giant: one brand, one look, five uses, four formats, five thicknesses.
    const collections = ["pierre-vive", "kore", "giant"].map((id) => byId(demo.collections, id, "collection"));
    const offered = demoFacets(lang).filter((facet) => ["app", "group", "thk"].includes(facet.id));
    const system = mountedListing(lang, { collections, facets: offered });
    const react = render(listingProps(lang, demoFacets(lang), collections), lang);
    expectComponentParity(withoutUnconfirmedEmptyBody(system, lang), react, templateWording(lang));
  });

  it("writes its labels as text, and disables from the start an option that no item holds, keeping it visible", () => {
    const [brand, ...rest] = demoFacets(lang);
    const facets: readonly FilterFacet[] = [
      {
        ...brand,
        label: "[Δοκιμή] Brand & «σειρά» <R11>",
        options: [...brand.options, { id: "none", label: "[Δοκιμή] Κατασκευαστής με πολύ μεγάλο ελληνικό όνομα & <ετικέτα>" }],
      },
      ...rest,
    ];
    const react = render(listingProps(lang, facets), lang);
    expectComponentParity(withoutUnconfirmedEmptyBody(mountedListing(lang, { facets }), lang), react, templateWording(lang));
    const boxes = [...JSDOM.fragment(react).querySelectorAll('input[value="none"]')];
    expect(boxes).toHaveLength(2);
    expect(boxes.every((box) => box.hasAttribute("disabled") && box.closest("[hidden]:not(.ad-popover, .ad-drawer)") === null)).toBe(true);
  });

  it("shows the empty state at once for a listing without items, its clear button hidden, as the original design package does", () => {
    const system = mountedListing(lang, { collections: [] }, [], part(".ad-empty"));
    const react = part(".ad-empty")(JSDOM.fragment(render(listingProps(lang, demoFacets(lang), []), lang)));
    expectComponentParity(withoutUnconfirmedEmptyBody(system, lang), react, templateWording(lang));
    const empty = JSDOM.fragment(react).firstElementChild;
    expect(empty?.hasAttribute("hidden")).toBe(false);
    expect(empty?.querySelector("button")?.hasAttribute("hidden")).toBe(true);
  });

  it("leaves out the sheet's button, the facets and the sheet when no facet is offered, keeping the sort and the count", () => {
    const giant = byId(demo.collections, "giant", "collection");
    const page = JSDOM.fragment(render(listingProps(lang, demoFacets(lang), [giant]), lang));
    expect(page.querySelector(".ad-filterbar__sheetbtn")).toBeNull();
    expect(page.querySelector(".ad-filterbar__facets")).toBeNull();
    expect(page.querySelector(".ad-drawer")).toBeNull();
    expect(page.querySelector(".ad-filterbar__sort select")).not.toBeNull();
    expect(page.querySelector(".ad-resultcount")?.textContent).toBe(`1 ${MESSAGES[lang].ds.collection1}`);
  });

  it("names a model listing's grid and words its count and empty state as the page gives them", () => {
    const props: FilterBarProps = {
      ...listingProps(lang, demoFacets(lang)),
      grid: "models",
      countUnit: { one: "[Δοκιμή] μοντέλο", other: "[Δοκιμή] μοντέλα" },
      emptyTitle: "[Δοκιμή] Κανένα μοντέλο δεν ταιριάζει.",
      visitHref: undefined,
    };
    const page = JSDOM.fragment(render(props, lang));
    expect(page.querySelector(".ad-grid")?.className).toBe("ad-grid ad-grid--models");
    expect(page.querySelector(".ad-resultcount")?.textContent).toBe(`${demo.collections.length} [Δοκιμή] μοντέλα`);
    expect(page.querySelector(".ad-empty h3")?.textContent).toBe("[Δοκιμή] Κανένα μοντέλο δεν ταιριάζει.");
    expect(page.querySelector(".ad-empty a")).toBeNull();
  });
});

interface PreviewListing {
  readonly id: string;
  readonly label: string;
  readonly options: ListingOptions;
  readonly actions: readonly SystemAction[];
}

/** The FilterBar preview's four listings, and what its script does to each (preview.html). */
const PREVIEW_LISTINGS: readonly PreviewListing[] = [
  { id: "f1", label: "live, nothing ticked", options: {}, actions: [] },
  { id: "f2", label: "applied: Kronos and outdoors", options: {}, actions: [tick("brand", "kronos"), tick("app", "outdoor")] },
  { id: "f3", label: "empty result: Florim and 12 mm", options: {}, actions: [tick("brand", "florim"), tick("thk", "12")] },
  {
    id: "f4",
    label: "phone: the sheet open, inline, floors ticked",
    options: { inlineSheet: true, sheetOpen: true },
    actions: [tick("app", "floor")],
  },
];

/** The content of one of the preview's listing boxes, as its script left it. */
function previewListing(id: string): string {
  const box = JSDOM.fragment(renderPreview("FilterBar")).querySelector(`#${id}`);
  if (box === null) throw new Error(`The FilterBar preview has no listing #${id}`);
  return box.innerHTML;
}

describe("the original design package's listing, as the tests build it", () => {
  it.each(PREVIEW_LISTINGS)("is the FilterBar preview's own, in Greek: $label", ({ id, options, actions }) => {
    expectComponentParity(withoutPreviewColumns(previewListing(id)), mountedListing("el", options, actions));
  });
});
