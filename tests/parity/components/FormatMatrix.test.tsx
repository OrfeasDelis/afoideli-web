// FormatMatrix (components/ui/FormatMatrix) against the original's tpl.formatMatrix, in both languages: Pierre Vive's
// sizes by surface, the table of the preview, then a collection built to stress it: a decimal thickness, a repeated
// row, a row with both an anti-slip and a label badge, a size only one surface has, a long Greek surface name, a
// surface that offers no size, and names the template escapes. The legend is the record's, since what a badge means is
// a fact of the maker's, not interface: the parity cases give Pierre Vive's, the one the template writes literally,
// and the legend tests place a record's own items around the interface's «— δεν διατίθεται». The preview's second
// table, decors and trims with code ranges, is the preview's own markup built from Pierre Vive's trims, which the
// site's schema does not hold (decors are products, shown as ModelCards); no component draws it. No colour or font
// literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { FormatMatrix, type FormatLegendItem } from "@/components/ui/FormatMatrix";
import {
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  MESSAGES,
  renderPreview,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { formatMatrixProps } from "@/components/ds-preview/demo/props/format-matrix";

/** A collection as tpl.formatMatrix reads it, surfaces and size rows only, with the cases the demo lacks. */
const STRESSED_COLLECTION = {
  surfaces: [
    { id: "naturale", name: "Naturale" },
    { id: "long", name: "Επιφάνεια με πολύ μεγάλο ελληνικό όνομα για έλεγχο αναδίπλωσης" },
    { id: "none", name: "Rigatino & «Cannettato» <R11>" },
  ],
  formats: {
    naturale: [
      { format: "120×240", thickness: 8.5, codes: {}, grip: false },
      { format: "120×240", thickness: 8.5, codes: {}, grip: false },
      { format: "60×120", thickness: 9, codes: {}, grip: true, label: "2.0" },
      { format: "Εξάγωνο 22×20", thickness: 9, codes: {} },
    ],
    long: [
      { format: "60×120", thickness: 20, codes: {}, label: "2.0" },
      { format: "Modulo 120 (60×90 + 60×30)", thickness: 9, codes: {}, grip: true },
    ],
  },
};

const stressCalls = (lang: Lang): readonly TemplateCall[] => [
  {
    label: "a decimal thickness, a repeated row, Grip with a label, a long Greek surface, a surface with no size",
    args: [STRESSED_COLLECTION, { lang }],
  },
];

describe.each(LANGS)("FormatMatrix in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.formatMatrix(lang), ...stressCalls(lang)])("has tpl.formatMatrix's markup: $label", ({ args }) => {
    expectTemplateParity("formatMatrix", args, <FormatMatrix {...formatMatrixProps(args)} />, lang);
  });
});

/** The legend's items as text, in order, and the badges among them. */
function legendOf(html: string): { readonly items: readonly string[]; readonly badges: readonly string[] } {
  const legend = JSDOM.fragment(html).querySelector(".ad-legend");
  return {
    items: [...(legend?.children ?? [])].map((item) => item.textContent ?? ""),
    badges: [...(legend?.querySelectorAll(".ad-badge") ?? [])].map((badge) => badge.textContent ?? ""),
  };
}

/** Pierre Vive's matrix in lang, with another record's legend. */
function withLegend(legend: readonly FormatLegendItem[], lang: Lang): string {
  const [pierreVive] = TEMPLATE_FIXTURES.formatMatrix(lang);
  return renderReact(<FormatMatrix {...formatMatrixProps(pierreVive.args)} legend={legend} />, { locale: lang });
}

describe.each(LANGS)("FormatMatrix's legend in %s", (lang) => {
  const dash = `— ${MESSAGES[lang].tpl.formatMatrix.notOffered}`;

  it("is the record's: its badges, then the dash's meaning, then its notes, each in the record's order", () => {
    const legend: readonly FormatLegendItem[] = [
      { meaning: "[Σημείωση για όλο τον πίνακα, με την πηγή της]" },
      { badge: "2.0", meaning: "[τι σημαίνει το 2.0, όπως το γράφει η πηγή]" },
      { badge: "", meaning: "[Δεύτερη σημείωση]" },
      { badge: "Grip", meaning: "[τι σημαίνει το Grip]" },
    ];
    expect(legendOf(withLegend(legend, lang))).toEqual({
      items: [
        "2.0 [τι σημαίνει το 2.0, όπως το γράφει η πηγή]",
        "Grip [τι σημαίνει το Grip]",
        dash,
        "[Σημείωση για όλο τον πίνακα, με την πηγή της]",
        "[Δεύτερη σημείωση]",
      ],
      badges: ["2.0", "Grip"],
    });
  });

  it("holds only the dash's meaning when the record's formatLegend is empty", () => {
    expect(legendOf(withLegend([], lang))).toEqual({ items: [dash], badges: [] });
  });
});

describe("the FormatMatrix preview", () => {
  it("calls tpl.formatMatrix only as the fixture does, twice, beside its own decors-and-trims table", () => {
    const wraps = [...JSDOM.fragment(renderPreview("FormatMatrix")).querySelectorAll(".ad-tablewrap")];
    const matrices = wraps.filter((wrap) => wrap.querySelector(".ad-table--matrix"));
    expect([wraps.length, matrices.length]).toEqual([3, 2]);
    const [fixture] = TEMPLATE_FIXTURES.formatMatrix("el");
    for (const wrap of matrices) {
      const legend = wrap.nextElementSibling;
      expect(legend?.matches(".ad-legend")).toBe(true);
      expectComponentParity(`${wrap.outerHTML}${legend?.outerHTML ?? ""}`, renderTemplate("formatMatrix", ...fixture.args));
    }
  });
});
