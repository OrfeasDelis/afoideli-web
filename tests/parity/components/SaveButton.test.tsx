// Step 1.7: SaveButton against tpl.saveButton, in both languages: the label naming the item, not saved and saved. The
// saved state is the system's own markup: the template's output after AfoiDeli.init syncs it with a saved list that
// holds the item, as the CollectionCard preview shows a saved card. Toggling it is step 1.9's. No colour or font
// literal appears here: npm run verify scans this file too.
import { describe, expect, it } from "vitest";
import { SaveButton } from "@/components/ds/SaveButton";
import {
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
import { saveButtonProps, systemSaved } from "../props/save-button.ts";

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

  it.each(calls)("has the system's markup once the item is saved: $label", ({ args }) => {
    const system = systemSaved(renderTemplate("saveButton", ...args));
    expect(system).toContain('aria-pressed="true"');
    const react = renderReact(<SaveButton {...saveButtonProps(args)} saved />, { locale: lang });
    expectComponentParity(system, react, templateWording(lang));
  });
});
