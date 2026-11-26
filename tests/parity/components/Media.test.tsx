// Media (components/ui/Media) against the original's tpl.media, in both languages: the preview's fixtures (a
// positioned context photograph loaded eagerly, a missing image, an isolated drawing contained on stone), then the
// frames other templates ask for (the composition's wide hero, a lazy 4:5 card image with a long Greek alt text, a
// missing wide image). No colour or font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { Media } from "@/components/ui/Media";
import {
  demo,
  expectTemplateParity,
  LANGS,
  localize,
  renderReact,
  renderReactPage,
  required,
  systemWord,
  TEMPLATE_FIXTURES,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { mediaProps } from "../props/media.ts";

/** Frames that the composition and the cards ask tpl.media for, beyond the three of the preview. */
function moreCalls(lang: Lang): readonly TemplateCall[] {
  const emptyLabel = systemWord(lang, "imagePending");
  const hero = demo.kitchen.media.hero;
  const bath = required(demo.collections[0].media.bath, "pierre-vive media.bath");
  const longGreekAlt = `${localize(bath.alt, "el")}: Επιτοίχιος νιπτήρας με ενσωματωμένη ποδιά, στην ίδια επιφάνεια με τους τοίχους`;
  return [
    {
      label: "the composition's hero: wide, positioned, lazy",
      args: [hero.src, localize(hero.alt, lang), { ratio: "ad-media--wide", pos: "50% 62%", emptyLabel }],
    },
    { label: "a card's 4:5 image, lazy, with a long Greek alt text", args: [bath.src, longGreekAlt, { ratio: "ad-media--4x5", emptyLabel }] },
    { label: "a missing wide image", args: ["", "", { ratio: "ad-media--wide", emptyLabel }] },
  ];
}

describe.each(LANGS)("Media in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.media(lang), ...moreCalls(lang)])("has tpl.media's markup: $label", ({ args }) => {
    expectTemplateParity("media", args, <Media {...mediaProps(args)} />, lang);
  });
});

describe("Media's image", () => {
  it("is next/image's one <img>, the frame's direct child, with the file's intrinsic width and height", () => {
    const [positioned] = TEMPLATE_FIXTURES.media("en");
    const props = mediaProps(positioned.args);
    const frame = JSDOM.fragment(renderReact(<Media {...props} />, { locale: "en" })).firstElementChild;
    expect(frame?.className).toBe("ad-media ad-media--3x2");
    expect(frame?.children).toHaveLength(1);
    const img = frame?.querySelector(":scope > img");
    expect(img?.getAttribute("data-nimg")).toBe("1");
    expect([img?.getAttribute("width"), img?.getAttribute("height")]).toEqual([String(props.image?.width), String(props.image?.height)]);
  });

  it("is preloaded from <head> when it loads eagerly, as React does on a page, and not when it loads lazily", () => {
    const [eager, , lazy] = TEMPLATE_FIXTURES.media("el");
    expect(renderReactPage(<Media {...mediaProps(eager.args)} />, { locale: "el" }).head).toMatch(/^<link rel="preload" as="image"/);
    expect(renderReactPage(<Media {...mediaProps(lazy.args)} />, { locale: "el" }).head).toBe("");
  });
});
