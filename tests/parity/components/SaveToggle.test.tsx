// SaveToggle's first markup (components/ui/SaveButton/SaveToggle.tsx), as the server renders it and hydration finds
// it, against the original's, in both languages: the card's toggle against tpl.saveButton (its fixtures and the stress
// cases of SaveButton.test.tsx), and the text button against the save buttons tpl.explorer, tpl.infoPanel and
// tpl.composition write. Each toggle saves the item the original's button carries in data-ad-save, plus its page. The
// server never knows the saved list, which is read after the page loads, so the first markup is always the unsaved
// one; the markup after a click is compared with the original's in tests/behaviour/save-toggle.test.tsx. No colour or
// font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { SaveToggle } from "@/components/ui/SaveButton";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  type Lang,
  type TemplateCall,
  type TemplateName,
} from "../component-parity.ts";
import { savedItemOf } from "../props/save-button.ts";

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

interface TextCase {
  readonly label: string;
  readonly template: TemplateName;
  readonly fixture: string;
  /** The button fills its column (.ad-btn--block). */
  readonly block: boolean;
}

const TEXT_CASES: readonly TextCase[] = [
  { label: "the range explorer's block button", template: "explorer", fixture: "Loire on Noble", block: true },
  { label: "the info panel's block button", template: "infoPanel", fixture: "Dave Cabinet Highline", block: true },
  { label: "the composition's button", template: "composition", fixture: "Kover Kitchen Outdoor", block: false },
];

/** The one text save button a template writes (data-ad-save-text): .ad-btn with the save icon and words. */
function textSaveButton(template: TemplateName, args: readonly unknown[]): string {
  const buttons = [...JSDOM.fragment(renderTemplate(template, ...args)).querySelectorAll("[data-ad-save-text]")];
  expect(buttons).toHaveLength(1);
  return buttons[0]?.outerHTML ?? "";
}

describe.each(LANGS)("SaveToggle in %s", (lang) => {
  const calls = [...TEMPLATE_FIXTURES.saveButton(lang), ...stress(lang)];

  it.each(calls)("renders tpl.saveButton's markup first, unsaved: $label", ({ args }) => {
    const system = renderTemplate("saveButton", ...args);
    expectComponentParity(system, renderReact(<SaveToggle item={savedItemOf(system)} />, { locale: lang }), templateWording(lang));
  });

  it.each(TEXT_CASES)("renders $label first, unsaved", ({ template, fixture, block }) => {
    const system = textSaveButton(template, fixtureArgs(template, lang, fixture));
    const element = <SaveToggle item={savedItemOf(system)} variant="secondary" block={block} />;
    expectComponentParity(system, renderReact(element, { locale: lang }), templateWording(lang));
  });

  it("renders the range selector's ghost save (M-6) as the secondary one in the ghost weight", () => {
    const system = textSaveButton("composition", fixtureArgs("composition", lang, "Kover Kitchen Outdoor"));
    const ghost = system.replace("ad-btn--secondary", "ad-btn--ghost");
    expect(ghost).not.toBe(system);
    const element = <SaveToggle item={savedItemOf(system)} variant="ghost" />;
    expectComponentParity(ghost, renderReact(element, { locale: lang }), templateWording(lang));
  });
});
