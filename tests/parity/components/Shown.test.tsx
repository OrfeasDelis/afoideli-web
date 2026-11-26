// Shown (components/ui/Shown) against the original's tpl.shown, in both languages: the demo's two calls (Pierre Vive's
// living room, the kitchen composition), every other «Στη φωτογραφία» list of the demo dataset, then the stress cases:
// a role outside the original's vocabulary, which the template writes as given, a long Greek name, characters the
// template escapes and an empty list. Two cases are the site's own: a row whose product has no page is text, not a
// dead link, so it compares with the template's row with its link taken off; and a size given as null is no size, as
// an empty one is. No colour or font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import type * as z from "zod";
import { Shown, type ShownItem } from "@/components/ui/Shown";
import {
  demo,
  editMarkup,
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { ShownRows, shownProps } from "@/components/ds-preview/demo/props/shown";

/** A «Στη φωτογραφία» list as the original stores it: [role, product, size] rows, at least one. */
const Rows = ShownRows.min(1);
type Rows = z.infer<typeof Rows>;

interface DemoList {
  readonly path: string;
  readonly rows: Rows;
}

/** Every «Στη φωτογραφία» list in the demo dataset, wherever an image or a composition holds one. */
function demoLists(value: unknown, path: string): readonly DemoList[] {
  if (Array.isArray(value)) return value.flatMap((item: unknown, index) => demoLists(item, `${path}[${index}]`));
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, item]: [string, unknown]) => {
    const rows = key === "shown" ? Rows.safeParse(item) : undefined;
    const own = rows?.success ? [{ path: `${path}.shown`, rows: rows.data }] : [];
    return [...own, ...demoLists(item, `${path}.${key}`)];
  });
}

const STRESS_ROWS: readonly { readonly label: string; readonly rows: Rows }[] = [
  { label: "a role outside the system's vocabulary, written as given", rows: [["mirror", "Specchio Tondo", "Ø 60"]] },
  {
    label: "a long Greek name that wraps",
    rows: [["washbasin", "Επιτοίχιος νιπτήρας με ενσωματωμένη ποδιά και ντουλάπι δύο συρταριών", "120×46"]],
  },
  { label: "characters the template escapes", rows: [["floor", "Kore & More «Β» <2026>", "60×120 \"Grip\""]] },
];

function calls(lang: Lang): readonly TemplateCall[] {
  return [
    ...TEMPLATE_FIXTURES.shown(lang),
    ...demoLists(demo, "demo").map(({ path, rows }) => ({ label: path, args: [rows, { lang }] })),
    ...STRESS_ROWS.map(({ label, rows }) => ({ label, args: [rows, { lang }] })),
  ];
}

/** The template's markup with every link replaced by its text. */
function unlinked(html: string): string {
  return editMarkup(html, (fragment) => {
    for (const link of fragment.querySelectorAll("a")) link.replaceWith(link.textContent ?? "");
  });
}

describe("the demo's «Στη φωτογραφία» lists", () => {
  it("are the nine the dataset holds: seven collection photographs, a model's first image and the composition", () => {
    expect(demoLists(demo, "demo").map(({ path }) => path)).toHaveLength(9);
  });
});

describe.each(LANGS)("Shown in %s", (lang) => {
  it.each(calls(lang))("has tpl.shown's markup: $label", ({ args }) => {
    expectTemplateParity("shown", args, <Shown {...shownProps(args)} />, lang);
  });

  it("renders nothing for an empty list, as the template writes nothing", () => {
    expect(renderTemplate("shown", [], { lang })).toBe("");
    expect(renderReact(<Shown items={[]} />, { locale: lang })).toBe("");
  });

  it("names a product with no page, or an empty one, in text, where the template would link it to #", () => {
    const rows: Rows = [["wall", "Pierre Vive Orval Noble", "120×280"], ["washbasin", "Pierre Vive Brionne Noble", ""]];
    const items: readonly ShownItem[] = [
      { role: rows[0][0], product: rows[0][1], size: rows[0][2] },
      { role: rows[1][0], product: rows[1][1], size: rows[1][2], href: "" },
    ];
    const system = unlinked(renderTemplate("shown", rows, { lang }));
    expectComponentParity(system, renderReact(<Shown items={items} />, { locale: lang }), templateWording(lang));
  });

  it("reads a size given as null as no size, as the template reads an empty one", () => {
    const system = renderTemplate("shown", [["niche", "Pierre Vive Morvan Noble 2.0", ""]], { lang });
    const items: readonly ShownItem[] = [{ role: "niche", product: "Pierre Vive Morvan Noble 2.0", size: null, href: "#" }];
    expectComponentParity(system, renderReact(<Shown items={items} />, { locale: lang }), templateWording(lang));
  });

  it("links a product to the page the view gives", () => {
    const items: readonly ShownItem[] = [{ role: "floor", product: "Kore Umber", size: "5×30", href: "/collections/brand-a-collection-1" }];
    const link = JSDOM.fragment(renderReact(<Shown items={items} />, { locale: lang })).querySelector(".ad-shown a");
    expect(link?.getAttribute("href")).toBe("/collections/brand-a-collection-1");
    expect(link?.textContent).toBe("Kore Umber");
  });
});
