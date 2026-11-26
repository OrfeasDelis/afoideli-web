// RangeExplorer's first markup (components/ui/RangeExplorer), as the server renders it and hydration finds it, against
// the original's tpl.explorer in both languages. The standard collection template draws it
// (components/templates/collection/RangeSection.tsx), and the tile layout reuses its parts. bindExplorer rewrites the
// explorer once as the page loads, with what the template has already written, so the template's markup is the
// reference, and the RangeExplorer preview after its init is proven the same. The legend is the record's
// (formatLegend), since what a badge means is a fact of the maker's: the cases give the text the template writes. The
// samples action is a link to the enquiry form when the view gives its address (withEnquiryLinks); the save button is
// the text SaveToggle, unsaved on the server. Stress cases: names the template escapes, a long Greek colour, a surface
// without a description or sizes, a row with both badges and one without the chosen colour's code. A missing material
// image, which the template cannot render, shows the dot-grid placeholder. No colour or font literal appears here: npm
// run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { RangeExplorer, type RangeExplorerProps } from "@/components/ui/RangeExplorer";
import {
  byId,
  demo,
  expectComponentParity,
  expectTemplateParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  renderPreview,
  renderReact,
  renderTemplate,
  required,
  TEMPLATE_FIXTURES,
  templateWording,
  withEnquiryLinks,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { explorerProps } from "@/components/ds-preview/demo/props/range-explorer";

const material = required(byId(demo.collections, "pierre-vive", "collection").material, "pierre-vive material");

/** A collection built to stress the explorer, with Pierre Vive's Loire and Orval images. */
const STRESSED = {
  id: "stress",
  name: "[Δοκιμή] Συλλογή «Δοκιμή» & <R11>",
  brand: "kronos",
  colours: [
    { id: "c1", name: "[Δοκιμή] Χρώμα με πολύ μεγάλο ελληνικό όνομα για έλεγχο αναδίπλωσης" },
    { id: "c2", name: "[Δοκιμή] B & \"C\"" },
  ],
  surfaces: [
    { id: "s1", name: "[Δοκιμή] Επιφάνεια <1>", desc: { el: "[Δοκιμή] περιγραφή", en: "[Test] description" }, image: "noble" },
    { id: "s2", name: "[Δοκιμή] S2", image: "trace" },
  ],
  formats: {
    s1: [
      { format: "Εξάγωνο 22×20", thickness: 8.5, codes: { c1: "[Δοκιμή] X&1" }, grip: true, label: "2.0" },
      { format: "60×120", thickness: 9, codes: { c2: "[Δοκιμή] X2" }, grip: false },
    ],
  },
  material: { c1: material.loire, c2: material.orval },
};

const stressCalls = (lang: Lang): readonly TemplateCall[] => [
  { label: "escaped names, a long Greek colour, both badges, a missing code", args: [STRESSED, { lang, colour: "c1", surface: "s1" }] },
  { label: "a surface without a description or sizes", args: [STRESSED, { lang, colour: "c2", surface: "s2" }] },
];

/** RangeExplorer's markup in lang, as the server renders it. */
function render(props: RangeExplorerProps, lang: Lang): string {
  return renderReact(<RangeExplorer {...props} />, { locale: lang });
}

describe.each(LANGS)("RangeExplorer in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.explorer(lang), ...stressCalls(lang)])("has tpl.explorer's markup: $label", ({ args }) => {
    expectTemplateParity("explorer", args, <RangeExplorer {...explorerProps(args)} />, lang);
  });

  it("writes the samples action as a link to the enquiry form when the view gives its address", () => {
    const args = fixtureArgs("explorer", lang, "Loire on Noble");
    const system = withEnquiryLinks(renderTemplate("explorer", ...args), '[data-ad-enquire="samples"]', "#enquiry");
    expectComponentParity(system, render({ ...explorerProps(args), enquiryHref: "#enquiry" }, lang), templateWording(lang));
  });

  it("leaves the legend out when the record has none", () => {
    const page = JSDOM.fragment(render({ ...explorerProps(fixtureArgs("explorer", lang, "Loire on Noble")), legend: undefined }, lang));
    expect(page.querySelector(".ad-formatlist")?.nextElementSibling).toBeNull();
    expect(page.querySelector(".ad-caption")).toBeNull();
  });

  it("shows the original design package's placeholder for a missing close-up and an empty chip for a missing swatch", () => {
    const props = explorerProps(fixtureArgs("explorer", lang, "Loire on Noble"));
    const missing: RangeExplorerProps = {
      ...props,
      material: { ...props.material, loire: { ...props.material.loire, noble: { closeUp: null, swatch: null } } },
    };
    const page = JSDOM.fragment(render(missing, lang));
    const media = page.querySelector(".ad-explorer__media");
    const placeholder = media?.querySelector(":scope > .ad-media.ad-media--4x5.ad-media--empty");
    expect(placeholder?.getAttribute("role")).toBe("img");
    expect(placeholder?.getAttribute("aria-label")).toBe(MESSAGES[lang].ds.imagePending);
    expect(media?.querySelector("img")).toBeNull();
    expect(media?.querySelector(".ad-explorer__tag")?.textContent).toBe("Loire · Noble");
    const loire = page.querySelector('[role="radio"][aria-checked="true"] .ad-swatch__chip');
    expect(loire?.childElementCount).toBe(0);
  });
});

describe("the RangeExplorer preview", () => {
  it("is the fixture's Loire on Noble, after its init", () => {
    const preview = JSDOM.fragment(renderPreview("RangeExplorer")).querySelector(".ad-explorer")?.outerHTML ?? "";
    expect(preview).not.toBe("");
    expectComponentParity(preview, render(explorerProps(fixtureArgs("explorer", "el", "Loire on Noble")), "el"));
  });
});

describe("RangeExplorer's first choice", () => {
  const props = explorerProps(fixtureArgs("explorer", "el", "Loire on Noble"));

  it("is the first colour and the first surface when the view names none", () => {
    const page = JSDOM.fragment(render({ ...props, defaultColour: undefined, defaultSurface: undefined }, "el"));
    expect(page.querySelector(".ad-explorer__tag")?.textContent).toBe("Loire · Noble");
  });

  it("refuses a range without colours or surfaces, and a first choice the range does not have", () => {
    expect(() => render({ ...props, colours: [] }, "el")).toThrow(/colour/);
    expect(() => render({ ...props, surfaces: [] }, "el")).toThrow(/surface/);
    expect(() => render({ ...props, defaultColour: "[none]" }, "el")).toThrow(/\[none\]/);
    expect(() => render({ ...props, defaultSurface: "[none]" }, "el")).toThrow(/\[none\]/);
  });
});
