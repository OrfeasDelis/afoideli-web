// SpecTable's two formats (components/ui/SpecTable), KeyFacts against the original's tpl.specs and TechTable against
// tpl.techTable, in both languages.
// Key facts: a model's, a composition's in the compact variant, the model's compact as the preview shows it in English,
// values exactly as printed, characters the template escapes, unknown values as a review build shows them, and no
// rows. Technical table: Pierre Vive's performance data (merged and separate cells, norms, the source line), one
// column, values exactly as printed, characters the template escapes, and unknown values. Then every list and table
// the SpecTable preview shows: it has no state cells. No colour or font literal appears here: npm run verify scans this
// file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { KeyFacts, TechTable } from "@/components/ui/SpecTable";
import {
  expectComponentParity,
  expectTemplateParity,
  fixtureArgs,
  LANGS,
  previewWording,
  renderPreview,
  renderReact,
  TEMPLATE_FIXTURES,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { keyFactsProps, techTableProps } from "@/components/ds-preview/demo/props/spec-table";

/** The model's key facts, as the fixtures and the preview pass them. */
const modelFacts = (lang: Lang): unknown => fixtureArgs("specs", lang, "a model's key facts")[0];
/** Pierre Vive's technical table, as the fixture and the preview pass it. */
const pierreVive = (lang: Lang): readonly unknown[] => fixtureArgs("techTable", lang, "Pierre Vive's performance table");

function specsStress(lang: Lang): readonly TemplateCall[] {
  return [
    { label: "a model's key facts, compact, as the preview shows them in English", args: [modelFacts(lang), { lang, compact: true }] },
    {
      label: "values exactly as printed, with a non-breaking space before each unit",
      args: [
        [
          { label: { el: "Ύψος · βάθος", en: "Height · depth" }, value: "880 mm · 600 mm" },
          { label: { el: "Απορρόφηση νερού", en: "Water absorption" }, value: { el: "0,08 %", en: "0.08 %" } },
        ],
        { lang },
      ],
    },
    {
      label: "long Greek labels and values with characters the template escapes",
      args: [
        [
          {
            label: { el: "Διαστάσεις «σώματος» & ποδιάς για επιτοίχια τοποθέτηση", en: "Body & apron \"size\"" },
            value: { el: "Κατά παραγγελία <έως 240 cm> 'Β'", en: "Made to order <up to 240 cm> 'B'" },
          },
        ],
        { lang },
      ],
    },
    {
      label: "unknown values, as a review build shows them",
      args: [[{ label: { el: "[PLACEHOLDER] Τύπος", en: "[PLACEHOLDER] Type" }, value: "[PLACEHOLDER]" }], { lang, compact: true }],
    },
    { label: "no rows: an empty list", args: [[], { lang }] },
  ];
}

function techStress(lang: Lang): readonly TemplateCall[] {
  return [
    {
      label: "one column, every row merged",
      args: [
        {
          columns: ["9 mm"],
          rows: [
            { label: { el: "Απορρόφηση νερού", en: "Water absorption" }, norm: "ISO 10545-3", values: ["0,08 %"], span: true },
            { label: { el: "Αντοχή σε παγετό", en: "Frost resistance" }, norm: "ISO 10545-12", values: ["Επιτυχής"], span: true },
          ],
          source: "Κατάλογος Kore & More, σ.12",
        },
        { lang },
      ],
    },
    {
      label: "values exactly as printed: decimal comma, non-breaking spaces, a dash, a superscript",
      args: [
        {
          columns: ["6 mm", "20 mm (2.0)"],
          rows: [
            { label: { el: "DCOF (υγρό)", en: "DCOF (wet)" }, norm: "ANSI A326.3", values: ["≥ 0,42", "—"] },
            { label: { el: "Αντοχή σε κάμψη", en: "Bending strength" }, norm: "ISO 10545-4", values: ["52 N/mm²", "50 N/mm²"] },
          ],
          source: "Κατάλογος Pierre Vive, σ.134–135",
        },
        { lang },
      ],
    },
    {
      label: "long Greek labels with characters the template escapes",
      args: [
        {
          columns: ["Noble <6 mm>", "Trace & Grip"],
          rows: [
            {
              label: { el: "Αντοχή σε θερμικό σοκ & χημικά «οξέα» σε εξωτερικούς χώρους", en: "Thermal shock & \"acid\" resistance" },
              norm: "ISO 10545-9 <A>",
              values: ["Επιτυχής", "Επιτυχής 'Β'"],
            },
          ],
          source: "Κατάλογος «Pierre Vive» & τεχνικό φύλλο, σ.134–135",
        },
        { lang },
      ],
    },
    {
      label: "unknown values, as a review build shows them",
      args: [
        {
          columns: ["[PLACEHOLDER]"],
          rows: [{ label: { el: "[PLACEHOLDER] Αντοχή", en: "[PLACEHOLDER] Strength" }, norm: "[PLACEHOLDER]", values: ["[PLACEHOLDER]"] }],
          source: "[PLACEHOLDER]",
        },
        { lang },
      ],
    },
  ];
}

describe.each(LANGS)("SpecTable in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.specs(lang), ...specsStress(lang)])("KeyFacts has tpl.specs' markup: $label", ({ args }) => {
    expectTemplateParity("specs", args, <KeyFacts {...keyFactsProps(args)} />, lang);
  });

  it.each([...TEMPLATE_FIXTURES.techTable(lang), ...techStress(lang)])("TechTable has tpl.techTable's markup: $label", ({ args }) => {
    expectTemplateParity("techTable", args, <TechTable {...techTableProps(args)} />, lang);
  });
});

describe("the SpecTable preview", () => {
  const preview = JSDOM.fragment(renderPreview("SpecTable"));

  it("shows three key-fact lists, two Greek and one English, each with the component's markup", () => {
    const lists = [...preview.querySelectorAll("dl.ad-specs")].map((list) => list.outerHTML);
    const ports = [
      renderReact(<KeyFacts {...keyFactsProps(fixtureArgs("specs", "el", "a model's key facts"))} />, { locale: "el" }),
      renderReact(<KeyFacts {...keyFactsProps(fixtureArgs("specs", "el", "a composition's facts, compact"))} />, { locale: "el" }),
      renderReact(<KeyFacts {...keyFactsProps([modelFacts("en"), { lang: "en", compact: true }])} />, { locale: "en" }),
    ];
    expect(lists).toHaveLength(ports.length);
    lists.forEach((html, index) => expectComponentParity(html, ports[index]));
  });

  it("shows Pierre Vive's table at full width and at 390px, each with the component's markup and its source line", () => {
    const tables = [...preview.querySelectorAll(".ad-tablewrap")].map(
      (wrap) => `${wrap.outerHTML}${wrap.nextElementSibling?.outerHTML ?? ""}`,
    );
    const port = renderReact(<TechTable {...techTableProps(pierreVive("el"))} />, { locale: "el" });
    expect(tables).toHaveLength(2);
    tables.forEach((html) => expectComponentParity(html, port, previewWording("el")));
  });
});
