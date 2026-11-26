// SaveButton (components/ui/SaveButton), the view of the save toggle, against the original's tpl.saveButton, in both
// languages: the label naming the item, not saved and saved. The saved state is the original's own markup: the
// template's output after AfoiDeli.init syncs it with a saved list that holds the item, as the CollectionCard preview
// shows a saved card. Then the Shortlist preview's three toggles; SaveToggle (SaveToggle.test.tsx,
// tests/behaviour/save-toggle.test.tsx) renders this view and toggles it. No colour or font literal appears here: npm
// run verify scans this file too.
import { JSDOM } from "jsdom";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { SaveButton } from "@/components/ui/SaveButton";
import {
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  previewCell,
  previewCells,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { saveButtonProps } from "@/components/ds-preview/demo/props/save-button";
import { systemSaved } from "../props/save-button.ts";

function stress(lang: Lang): readonly TemplateCall[] {
  return [
    {
      label: "a long Greek name",
      args: [{ id: "long-name", name: "Επιτοίχιος νιπτήρας με ενσωματωμένη ποδιά και συρτάρι", brand: "Kronos" }, lang],
    },
    {
      label: "characters the template escapes",
      args: [{ id: "kore-more", name: "Kore & More \"Groove\" <5×30> 'Β'", brand: "Kronos" }, lang],
    },
  ];
}

describe.each(LANGS)("SaveButton in %s", (lang) => {
  const calls = [...TEMPLATE_FIXTURES.saveButton(lang), ...stress(lang)];

  it.each(calls)("has tpl.saveButton's markup: $label", ({ args }) => {
    expectTemplateParity("saveButton", args, <SaveButton {...saveButtonProps(args)} />, lang);
  });

  it.each(calls)("has the original design package's markup once the item is saved: $label", ({ args }) => {
    const system = systemSaved(renderTemplate("saveButton", ...args));
    expect(system).toContain('aria-pressed="true"');
    const react = renderReact(<SaveButton {...saveButtonProps(args)} saved />, { locale: lang });
    expectComponentParity(system, react, templateWording(lang));
  });
});

interface PreviewCase {
  readonly label: string;
  readonly element: ReactElement;
}

/** The Shortlist preview's toggles: Pierre Vive, Dave Cabinet Highline (which the preview saves after init) and Kore. */
const SHORTLIST_CELLS: readonly PreviewCase[] = [
  { label: "Not saved", element: <SaveButton name="Pierre Vive" /> },
  { label: "Saved", element: <SaveButton name="Dave Cabinet Highline" saved /> },
  { label: "Focus", element: <SaveButton name="Kore" state="is-focus" /> },
];

describe("the Shortlist preview's save toggles (Greek, as the preview is written)", () => {
  it("are covered cell by cell", () => {
    expect(previewCells("Shortlist").map((cell) => cell.label)).toEqual(SHORTLIST_CELLS.map((cell) => cell.label));
  });

  it.each(SHORTLIST_CELLS)("$label has the preview's toggle", ({ label, element }) => {
    // The cell holds the toggle in a sized, positioned box that only the preview draws.
    const toggle = JSDOM.fragment(previewCell(previewCells("Shortlist"), label).html).querySelector(".ad-savebtn");
    expectComponentParity(toggle?.outerHTML ?? "", renderReact(element, { locale: "el" }));
  });
});
