// SwatchStrip (components/ui/SwatchStrip) against the original's tpl.swatchStrip, in both languages: Giant's eight
// textures (six and +2) and Pierre Vive's four colours, then six exactly, a lower maximum, no maximum given, a colour
// without a material image, long Greek names with characters the template escapes, and no colours at all. The strip
// is static markup on the cards; it has no behaviour. The tests prove the original's «+n» rule over a table of colour
// counts and maxima, and that the strip refuses a maximum that is not a positive whole number, where the template's
// `max || 6` would read 0 as six and slice from the end for a negative one. No colour or font literal appears here:
// npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { SwatchStrip } from "@/components/ui/SwatchStrip";
import {
  byId,
  demo,
  expectTemplateParity,
  LANGS,
  renderReact,
  TEMPLATE_FIXTURES,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { swatchColours, swatchStripProps } from "@/components/ds-preview/demo/props/swatch-strip";

function colours(id: string): (typeof demo.collections)[number]["colours"] {
  return byId(demo.collections, id, "collection").colours;
}

function stress(lang: Lang): readonly TemplateCall[] {
  const [loire, orval] = colours("pierre-vive");
  return [
    { label: "six colours: all shown, no count", args: [colours("sensiterre"), 6, lang] },
    { label: "four colours, at most three: +1", args: [colours("pierre-vive"), 3, lang] },
    { label: "no maximum given: six, then +2", args: [colours("giant"), undefined, lang] },
    {
      label: "a colour without a material image: an empty chip, never a painted one",
      args: [[{ id: "bianco", name: "Bianco", swatch: null }, loire, orval], 6, lang],
    },
    {
      label: "long Greek names with characters the template escapes",
      args: [
        [
          { id: "petra", name: "Γκρι ανοιχτό «Πέτρα» & άμμος <ματ>", swatch: loire.swatch },
          { id: "terracotta", name: "Ανοιχτό καφέ 'Τερακότα' \"παλαιωμένο\"", swatch: orval.swatch },
        ],
        6,
        lang,
      ],
    },
    { label: "no colours: nothing", args: [[], 6, lang] },
  ];
}

describe.each(LANGS)("SwatchStrip in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.swatchStrip(lang), ...stress(lang)])("has tpl.swatchStrip's markup: $label", ({ args }) => {
    expectTemplateParity("swatchStrip", args, <SwatchStrip {...swatchStripProps(args)} />, lang);
  });
});

/** Eighteen demo colours with material images: Giant's eight, SensiTerre's six and Pierre Vive's four. */
const POOL = [...colours("giant"), ...colours("sensiterre"), ...colours("pierre-vive")];
const COUNTS = [0, 1, 5, 6, 7, 9, 18] as const;
const MAXIMA = [undefined, 1, 3, 6, 8] as const;

describe.each(LANGS)("SwatchStrip's «+n» rule in %s", (lang) => {
  const table = COUNTS.flatMap((count) => MAXIMA.map((max) => ({ count, max })));

  it.each(table)("shows at most $max chips of $count colours, then the count of the rest", ({ count, max }) => {
    const args = [POOL.slice(0, count), max, lang];
    expectTemplateParity("swatchStrip", args, <SwatchStrip {...swatchStripProps(args)} />, lang);
  });

  it.each([0, -1, 2.5, Number.NaN])("refuses a maximum of %s chips", (max) => {
    expect(() => renderReact(<SwatchStrip colours={swatchColours(POOL)} max={max} />, { locale: lang })).toThrow(RangeError);
  });
});

describe("SwatchStrip's chips", () => {
  it("hold next/image's <img>, decorative and lazy: each chip and the list carry the names", () => {
    const props = swatchStripProps([colours("pierre-vive"), 6, "el"]);
    const strip = JSDOM.fragment(renderReact(<SwatchStrip {...props} />, { locale: "el" })).firstElementChild;
    const images = [...(strip?.querySelectorAll(":scope > li > img") ?? [])];
    expect(images).toHaveLength(4);
    for (const image of images) {
      expect([image.getAttribute("data-nimg"), image.getAttribute("alt"), image.getAttribute("loading")]).toEqual(["1", "", "lazy"]);
    }
  });
});
