// CompositionModule and ModulesDrawing (components/ui/CompositionModule) against the original's tpl.composition and
// tpl.modulesSvg, in both languages.
// The module: Kover Kitchen Outdoor as the preview shows it; a long Greek name, summary and unit label; a missing
// photograph; two units with no fitting drawn, nothing shown and the appliances in Greek only; then the project
// enquiry as the site writes it, a link, and a programme without the manufacturer's drawing. The front view alone: one
// unit, five units with long Greek labels, a width and a height with decimals. No colour or font literal appears here:
// npm run verify scans this file too.
import { JSDOM } from "jsdom";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { CompositionModule, ModulesDrawing, type CompositionModuleProps } from "@/components/ui/CompositionModule";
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
  unlabelledMediaWording,
  withEnquiryLinks,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { compositionProps, modulesDrawingProps } from "@/components/ds-preview/demo/props/composition";

const { kitchen } = demo;
const [corner, central, cornerB] = kitchen.composition;

type Change = (props: CompositionModuleProps) => CompositionModuleProps;

/** CompositionModule for one call of tpl.composition, with any change the site makes to its props. */
function composition(args: readonly unknown[], change: Change = (props) => props): ReactElement {
  return <CompositionModule {...change(compositionProps(args))} />;
}

/** The original's markup with the manufacturer's drawing, the last figure of the front-view column, taken out. */
function withoutDrawing(html: string): string {
  return editMarkup(html, (fragment) => {
    const figures = fragment.querySelectorAll(".ad-composition__grid > .ad-stack:last-child > figure");
    expect(figures).toHaveLength(1);
    figures[0].remove();
  });
}

function compositionStress(lang: Lang): readonly TemplateCall[] {
  const longCorner = { ...corner, label: { el: "Γωνιακή μονάδα με ντουλάπι αποθήκευσης και συρτάρια", en: "Corner module with a cupboard and drawers" } };
  return [
    {
      label: "a long Greek name, summary and unit label",
      args: [
        {
          ...kitchen,
          id: "long-greek",
          name: "Σύνθεση κουζίνας εξωτερικού χώρου με πολύ μεγάλο όνομα για έλεγχο αναδίπλωσης",
          summary: { el: "Δοκιμή μεγάλων ελληνικών κειμένων: η περιγραφή αναδιπλώνεται χωρίς να κόβει λέξεις.", en: "A long text that wraps without cutting words." },
          composition: [longCorner, central, cornerB],
        },
        { lang },
      ],
    },
    { label: "a missing photograph", args: [{ ...kitchen, id: "no-photo", media: { ...kitchen.media, hero: { ...kitchen.media.hero, src: "" } } }, { lang }] },
    {
      label: "two units with no fitting drawn, nothing shown, the appliances in Greek only",
      args: [
        {
          ...kitchen,
          id: "two-units",
          composition: [
            { id: "left", label: { el: "Μονάδα αποθήκευσης", en: "Storage module" }, width: 900, fit: null },
            { id: "right", label: { el: "Μονάδα πάγκου", en: "Worktop module" }, width: 1500, fit: { el: "με νεροχύτη", en: "with sink" } },
          ],
          shown: [],
          integrates: { el: kitchen.integrates.el },
        },
        { lang },
      ],
    },
  ];
}

function modulesStress(lang: Lang): readonly TemplateCall[] {
  const storage = { id: "storage", label: { el: "Μονάδα αποθήκευσης με ανοιχτά ράφια", en: "Storage unit with open shelves" }, width: 600, fit: null };
  const cooktops = { id: "cooktops", label: { el: "Μονάδα με εστίες και πλάκα ψησίματος", en: "Unit with cooktops and a griddle" }, width: 900, fit: { el: "με εστίες", en: "with cooktops" } };
  return [
    { label: "one unit", args: [{ composition: [corner], dims: { height: 880 } }, lang] },
    { label: "five units of different widths, long Greek labels", args: [{ composition: [corner, storage, central, cooktops, cornerB], dims: { height: 900 } }, lang] },
    { label: "a width and a height with decimals", args: [{ composition: [{ ...central, width: 612.5 }, cornerB], dims: { height: 720.5 } }, lang] },
  ];
}

describe("the CompositionModule preview", () => {
  it("shows Kover Kitchen Outdoor, as the template fixture renders it (its toast is tested with the behaviour)", () => {
    const sections = [...JSDOM.fragment(renderPreview("CompositionModule")).querySelectorAll("section.ad-composition")];
    const fixtures = TEMPLATE_FIXTURES.composition("el");
    expect(sections).toHaveLength(fixtures.length);
    sections.forEach((section, index) => expectComponentParity(section.outerHTML, renderTemplate("composition", ...fixtures[index].args)));
  });
});

describe.each(LANGS)("CompositionModule in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.composition(lang), ...compositionStress(lang)])("has tpl.composition's markup: $label", ({ args }) => {
    const react = renderReact(composition(args), { locale: lang });
    expectComponentParity(renderTemplate("composition", ...args), react, unlabelledMediaWording(lang));
  });

  it("starts the project enquiry with a link to the enquiry form, in place of the original design package's button", () => {
    const [{ args }] = TEMPLATE_FIXTURES.composition(lang);
    const system = withEnquiryLinks(renderTemplate("composition", ...args), "button.ad-btn--primary", "#enquiry");
    const react = renderReact(composition(args, (props) => ({ ...props, enquiryHref: "#enquiry" })), { locale: lang });
    expectComponentParity(system, react, unlabelledMediaWording(lang));
  });

  it("leaves out the manufacturer's drawing when the programme has none, and the caption's list when nothing is shown", () => {
    const [{ args }] = TEMPLATE_FIXTURES.composition(lang);
    const react = renderReact(composition(args, (props) => ({ ...props, media: { hero: props.media.hero } })), { locale: lang });
    expectComponentParity(withoutDrawing(renderTemplate("composition", ...args)), react, unlabelledMediaWording(lang));
    const bare = JSDOM.fragment(renderReact(composition(args, (props) => ({ ...props, shown: undefined })), { locale: lang }));
    expect(bare.querySelector("figure > .ad-figcaption")?.childElementCount).toBe(0);
  });
});

describe.each(LANGS)("ModulesDrawing in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.modulesSvg(lang), ...modulesStress(lang)])("has tpl.modulesSvg's markup: $label", ({ args }) => {
    expectTemplateParity("modulesSvg", args, <ModulesDrawing {...modulesDrawingProps(args)} />, lang);
  });

  it("refuses to draw a composition without units", () => {
    expect(() => renderReact(<ModulesDrawing composition={[]} dims={{ height: 880 }} />, { locale: lang })).toThrow(/at least one unit/);
  });
});
