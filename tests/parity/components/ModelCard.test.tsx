// Step 1.7: ModelCard against tpl.modelCard, in both languages: the cards the preview and the proof pages write (a
// bathroom model in context, models with a finish note, a decor inside its collection, a drawing contained on stone,
// hover, an availability status line, a missing image with a long Greek name), then a model with a programme and a
// collection, an isolated product without alt text, the site's availability sentence as the status line, facts with a
// status, and characters the template escapes; each again once saved. Then the preview's own cells, which are Greek
// only: in English its composed save label cannot be read through the register, and the fixtures above make the same
// calls in both languages. No colour or font literal appears here: npm run verify scans this file too.
import { describe, expect, it } from "vitest";
import * as z from "zod";
import { ModelCard } from "@/components/ds/ModelCard";
import {
  byId,
  demo,
  expectComponentParity,
  expectTemplateParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  previewCell,
  previewCells,
  previewWording,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { modelCardProps } from "../props/model-card.ts";
import { systemSaved } from "../props/save-button.ts";

function model(id: string): (typeof demo.models)[number] {
  return byId(demo.models, id, "model");
}

/** A manufacturer's drawing with no alt text: the card names it by the model, and contains it on stone. */
const drawingWithoutAlt = {
  id: "kover-drawing-plan",
  kind: "model",
  name: "Kover Kitchen Outdoor",
  brand: "kronos",
  programme: null,
  type: { el: "Σχέδιο κατασκευαστή, σε κάτοψη", en: "Manufacturer's drawing, in plan" },
  image: demo.kitchen.media.drawing.src,
  media: "isolated",
};

function stress(lang: Lang): readonly TemplateCall[] {
  const backwall = model("backwall");
  const availability = MESSAGES[lang].ds.availability;
  return [
    {
      label: "a programme and a collection: both after the brand",
      args: [{ ...backwall, collection: "pierre-vive" }, { lang, facts: ["Στη φωτογραφία: Brionne Noble"] }],
    },
    { label: "an isolated product without alt text: named by the model, contained", args: [drawingWithoutAlt, { lang }] },
    { label: "the site's availability sentence as the status line, no facts", args: [model("flow"), { lang, status: availability }] },
    { label: "facts and a status line", args: [backwall, { lang, facts: ["Στη φωτογραφία: Brionne Noble"], status: availability }] },
    {
      label: "characters the template escapes",
      args: [
        {
          ...model("flow"),
          name: "Flow & Co <Round>",
          programme: "Kover \"Bathroom\"",
          type: { el: "Νιπτήρες «Flow» & ντουζιέρες", en: "Washbasins 'Flow' & <trays>" },
        },
        { lang, facts: ["Ø 40 & 50 cm"], status: "«Κατόπιν ερωτήματος» & <σύντομα>" },
      ],
    },
  ];
}

/** The preview's status sentence for unknown availability: the preview's own copy, not a string of the system's. */
const PREVIEW_STATUS = "Διαθεσιμότητα: επιβεβαίωση κατόπιν ερωτήματος";

interface PreviewCase {
  readonly label: string;
  /** The template fixture that makes the cell's call. */
  readonly fixture: string;
  /** The options the preview's call gives otherwise than the fixture's. */
  readonly differs?: Readonly<Record<string, unknown>>;
}

const PREVIEW_CASES: readonly PreviewCase[] = [
  { label: "Drawing or isolated product: contain on stone", fixture: "drawing or isolated product: contained on stone" },
  { label: "Hover", fixture: "hover" },
  {
    label: "Availability unknown: neutral, never «εξαντλημένο»",
    fixture: "availability unknown: a neutral status line",
    differs: { status: PREVIEW_STATUS },
  },
  { label: "Missing image, long Greek name", fixture: "missing image, long Greek name" },
];

const Options = z.record(z.string(), z.unknown());

/** The preview's call for a cell: the fixture's record and options, with what the preview gives otherwise. */
function previewArgs({ fixture, differs }: PreviewCase): readonly unknown[] {
  const [record, options] = fixtureArgs("modelCard", "el", fixture);
  return [record, { ...Options.parse(options), ...differs }];
}

describe.each(LANGS)("ModelCard in %s", (lang) => {
  const calls = [...TEMPLATE_FIXTURES.modelCard(lang), ...stress(lang)];

  it.each(calls)("has tpl.modelCard's markup: $label", ({ args }) => {
    expectTemplateParity("modelCard", args, <ModelCard {...modelCardProps(args)} />, lang);
  });

  it.each(calls)("has the system's markup once the model is saved: $label", ({ args }) => {
    const system = systemSaved(renderTemplate("modelCard", ...args));
    expect(system).toContain('aria-pressed="true"');
    const react = renderReact(<ModelCard {...modelCardProps(args)} saved />, { locale: lang });
    expectComponentParity(system, react, templateWording(lang));
  });
});

describe("the ModelCard preview", () => {
  it("is covered cell by cell", () => {
    expect(previewCells("ModelCard").map((cell) => cell.label)).toEqual(PREVIEW_CASES.map((item) => item.label));
  });

  it.each(PREVIEW_CASES)("$label has the preview's markup", (item) => {
    const element = <ModelCard {...modelCardProps(previewArgs(item))} />;
    const cell = previewCell(previewCells("ModelCard"), item.label);
    expectComponentParity(cell.html, renderReact(element, { locale: "el" }), previewWording("el"));
  });
});
