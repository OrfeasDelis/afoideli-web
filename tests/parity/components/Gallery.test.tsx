// Gallery's first markup (components/ui/Gallery) against the original's tpl.gallery, in both languages: the stage with
// the first image, its counter «1 / 5» and the previous and next buttons; the thumbnails as buttons in a list, the
// first current (aria-current), each named «Εικόνα n από 5: …»; the first image's «Στη φωτογραφία» rows as the
// caption; and the polite live region, present and empty before anything is announced. Then one image, a first image
// without rows, a role the vocabulary lacks and characters the template escapes; and the Gallery preview's two
// galleries. The markup after each step is compared with the original's own behaviour in
// tests/behaviour/gallery.test.tsx. No colour or font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { Gallery } from "@/components/ui/Gallery";
import {
  byId,
  demo,
  expectComponentParity,
  expectTemplateParity,
  fixtureArgs,
  LANGS,
  previewWording,
  renderPreview,
  renderReact,
  required,
  TEMPLATE_FIXTURES,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { galleryProps } from "@/components/ds-preview/demo/props/gallery";

const gallery = required(byId(demo.models, "highline", "model").gallery, "highline gallery");
const [first, second] = gallery;

function stress(lang: Lang): readonly TemplateCall[] {
  return [
    { label: "one image: 1 / 1", args: [[second], { lang }] },
    { label: "the first image without rows: an empty caption", args: [[second, first], { lang }] },
    {
      label: "a role the vocabulary lacks, written as given",
      args: [[{ ...first, shown: [["mirror", "[Δοκιμή] Καθρέπτης Kover", ""]] }], { lang }],
    },
    {
      label: "characters the template escapes in the alt text and the rows",
      args: [
        [
          {
            src: first.src,
            alt: { el: "[Δοκιμή] Highline «Morvan» & <Noble> 'Β'", en: "[Test] Highline \"Morvan\" & <Noble>" },
            shown: [["wall", "Pierre Vive & «Morvan» <Noble>", "120×280"]],
          },
          second,
        ],
        { lang },
      ],
    },
  ];
}

describe.each(LANGS)("Gallery in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.gallery(lang), ...stress(lang)])("has tpl.gallery's first markup: $label", ({ args }) => {
    expectTemplateParity("gallery", args, <Gallery {...galleryProps(args)} />, lang);
  });

  it("refuses a gallery without images, which has nothing to stage", () => {
    expect(() => renderReact(<Gallery images={[]} />, { locale: lang })).toThrow(RangeError);
  });
});

describe("the Gallery preview (Greek, as the preview is written)", () => {
  it("shows the fixture's gallery twice, beside the info column and at 390px", () => {
    const galleries = [...JSDOM.fragment(renderPreview("Gallery")).querySelectorAll(".ad-gallery")];
    expect(galleries).toHaveLength(2);
    const props = galleryProps(fixtureArgs("gallery", "el", "Dave Cabinet Highline, five images"));
    const react = renderReact(<Gallery {...props} />, { locale: "el" });
    for (const element of galleries) expectComponentParity(element.outerHTML, react, previewWording("el"));
  });
});
