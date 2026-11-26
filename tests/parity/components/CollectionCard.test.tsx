// CollectionCard (components/ui/CollectionCard) against the original's tpl.collectionCard, in both languages: the
// cards the preview and the proof category page write (Pierre Vive, SensiTerre and Kore; hover; keyboard focus without
// the strip; a missing image; a long Greek name with eight swatches; a filtered listing's card with its address), then
// a collection without colours, one without facts, a positioned image loaded lazily and characters the template
// escapes. Then the preview's own cells, which are Greek only: in English the preview's composed labels (the save
// label, «Χρώματα: …») cannot be read through the register, and the fixtures above make the same calls in both
// languages. This is the card's first markup, as the server renders it: its save toggle reads the saved list after the
// page loads, so the saved card, and the preview's saved cell, are compared after a click in
// tests/behaviour/card-save.test.tsx. No colour or font literal appears here: npm run verify scans this file too.
import { describe, expect, it } from "vitest";
import { CollectionCard } from "@/components/ui/CollectionCard";
import {
  byId,
  demo,
  expectComponentParity,
  expectTemplateParity,
  fixtureArgs,
  LANGS,
  previewCell,
  previewCells,
  previewWording,
  renderReact,
  TEMPLATE_FIXTURES,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";

function collection(id: string): (typeof demo.collections)[number] {
  return byId(demo.collections, id, "collection");
}

function stress(lang: Lang): readonly TemplateCall[] {
  const kore = collection("kore");
  return [
    { label: "a collection without colours: no strip", args: [collection("crush"), { lang, eager: true }] },
    { label: "no facts: no list", args: [{ ...collection("giant"), facts: { el: [], en: [] } }, { lang }] },
    { label: "a positioned image, loaded lazily", args: [kore, { lang, pos: "50% 30%" }] },
    {
      label: "characters the template escapes",
      args: [
        {
          ...kore,
          name: "Kore & More <Groove>",
          summary: { el: "«Ολόσωμο» πορσελανάτο & \"brick\" 5×30.", en: "Full-body 'brick' & <groove>, 5×30." },
          facts: { el: ["6 χρώματα", "5×30 & 2,5×30 cm"], en: ["6 colours", "5×30 & 2.5×30 cm"] },
        },
        { lang, eager: true },
      ],
    },
  ];
}

interface PreviewCase {
  readonly label: string;
  /** The template fixture that makes the cell's call. */
  readonly fixture: string;
  /**
   * After init the preview saves SensiTerre, so its card with the missing image shows the saved state: compared after a
   * click in tests/behaviour/card-save.test.tsx.
   */
  readonly saved?: boolean;
}

const PREVIEW_CASES: readonly PreviewCase[] = [
  { label: "Hover: name underlined, image 1.5% zoom", fixture: "hover: name underlined, image zoom" },
  { label: "Keyboard focus: ring around the card", fixture: "keyboard focus, no swatches" },
  { label: "Missing image: sketch-block dot grid", fixture: "missing image", saved: true },
  { label: "Long Greek name, 8 swatches (+2)", fixture: "long Greek name, eight swatches (+2)" },
];

describe.each(LANGS)("CollectionCard in %s", (lang) => {
  const calls = [...TEMPLATE_FIXTURES.collectionCard(lang), ...stress(lang)];

  it.each(calls)("has tpl.collectionCard's markup: $label", ({ args }) => {
    expectTemplateParity("collectionCard", args, <CollectionCard {...collectionCardProps(args)} />, lang);
  });
});

describe("the CollectionCard preview", () => {
  it("is covered cell by cell", () => {
    expect(previewCells("CollectionCard").map((cell) => cell.label)).toEqual(PREVIEW_CASES.map((item) => item.label));
  });

  it.each(PREVIEW_CASES.filter((item) => !item.saved))("$label has the preview's markup", ({ label, fixture }) => {
    const element = <CollectionCard {...collectionCardProps(fixtureArgs("collectionCard", "el", fixture))} />;
    const cell = previewCell(previewCells("CollectionCard"), label);
    expectComponentParity(cell.html, renderReact(element, { locale: "el" }), previewWording("el"));
  });
});
