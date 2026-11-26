// CategoryTabs (components/ui/CategoryTabs) against the original's tpl.tabs, in both languages: the tile
// sub-categories with All or Stone look current, named, or with the original's default name, which the original
// writes in Greek on English pages too and messages word "Subcategories" there (the register's replacement); the
// preview's three lists, the washbasin types among them; long Greek labels, labels the template escapes and no
// current tab; then the tabs linked to their sub-categories' addresses, as the site would link them. No colour or font
// literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { CategoryTabs } from "@/components/ui/CategoryTabs";
import {
  demo,
  editMarkup,
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  renderPreview,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  type TemplateCall,
} from "../component-parity.ts";
import { categoryTabsProps } from "@/components/ds-preview/demo/props/category-tabs";

const [tiles] = demo.categories;

/** The preview's tile tabs: All, then the tile sub-categories with their Greek labels, proposed ones marked. */
const TILE_TABS = [{ id: "all", label: "Όλα" }, ...tiles.subs.map((sub) => ({ id: sub.id, label: sub.el }))];

/** The preview's washbasin types, from the live catalogue. */
const BASIN_TABS = [
  { id: "all", label: "Όλοι οι νιπτήρες" },
  { id: "a", label: "Επιτραπέζιοι" },
  { id: "b", label: "Κρεμαστοί" },
  { id: "c", label: "Ημιένθετοι" },
  { id: "d", label: "Υποκαθήμενοι" },
  { id: "e", label: "Δαπέδου" },
  { id: "f", label: "Διάφοροι" },
];

/** The preview's three calls of tpl.tabs, in its order. */
const PREVIEW_CALLS: readonly TemplateCall[] = [
  { label: "preview: tiles, All current", args: [TILE_TABS, "all", { label: "Υποκατηγορίες πλακιδίων" }] },
  { label: "preview: washbasin types, wall-hung current", args: [BASIN_TABS, "b", { label: "Τύποι νιπτήρα" }] },
  { label: "preview: tiles at 390px, Stone look current", args: [TILE_TABS, "stone", { label: "Υποκατηγορίες πλακιδίων" }] },
];

const STRESS: readonly TemplateCall[] = [
  {
    label: "long Greek labels",
    args: [
      [
        { id: "all", label: "Όλα τα είδη υγιεινής και τα έπιπλα μπάνιου" },
        { id: "wc", label: "Λεκάνες και μπιντέ, επιδαπέδια και κρεμαστά" },
        { id: "basins", label: "Νιπτήρες επιτραπέζιοι, κρεμαστοί και ημιένθετοι" },
      ],
      "wc",
      { label: "Είδη υγιεινής και έπιπλα μπάνιου ανά τύπο" },
    ],
  },
  {
    label: "labels the template escapes, and no tab current",
    args: [[{ id: "kore", label: "Kore & More <5×30>" }, { id: "quote", label: "«Όψη» \"πέτρας\" 'Β'*" }], "none", { label: "Kore & More" }],
  },
];

/** The original's markup with each tab linked, in order, to the given addresses. */
function withHrefs(html: string, hrefs: readonly string[]): string {
  return editMarkup(html, (fragment) => {
    const links = [...fragment.querySelectorAll("a.ad-tab")];
    expect(links).toHaveLength(hrefs.length);
    links.forEach((link, index) => link.setAttribute("href", hrefs[index]));
  });
}

describe("the CategoryTabs preview", () => {
  it("is the three lists of PREVIEW_CALLS, in order", () => {
    const lists = [...JSDOM.fragment(renderPreview("CategoryTabs")).querySelectorAll("nav.ad-tabs")];
    expect(lists).toHaveLength(PREVIEW_CALLS.length);
    lists.forEach((list, index) => expectComponentParity(list.outerHTML, renderTemplate("tabs", ...PREVIEW_CALLS[index].args)));
  });
});

describe.each(LANGS)("CategoryTabs in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.tabs(lang), ...PREVIEW_CALLS, ...STRESS])("has tpl.tabs's markup: $label", ({ args }) => {
    expectTemplateParity("tabs", args, <CategoryTabs {...categoryTabsProps(args)} />, lang);
  });

  it("links each tab to its sub-category's address", () => {
    const [{ args }] = TEMPLATE_FIXTURES.tabs(lang);
    const props = categoryTabsProps(args, (id) => (lang === "en" ? `/en/tiles/${id}` : `/tiles/${id}`));
    const system = withHrefs(renderTemplate("tabs", ...args), props.items.map((item) => item.href));
    expectComponentParity(system, renderReact(<CategoryTabs {...props} />, { locale: lang }), templateWording(lang));
  });
});
