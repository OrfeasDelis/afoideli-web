// Step 1.7: ArrowLink (components/ds/Button, ported with the Button family) against the arrow links the templates
// write, in both languages: the products panel's two (all products, all brands), the info panel's showroom visit and
// the editorial split's link, then a long Greek label in the editorial split. The labels come from messages, as on
// the site, or are the editorial's own words. The Button preview's arrow links, on paper and on ink, are compared in
// Button.test.tsx. No colour or font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { ArrowLink } from "@/components/ds/Button";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  renderReact,
  renderTemplate,
  templateWording,
  type Lang,
  type TemplateName,
} from "../component-parity.ts";

const LONG_GREEK = "Δείτε όλα τα διακοσμητικά και τα ψηφιδωτά της σειράς στη συλλογή";

interface ArrowCase {
  readonly label: string;
  readonly template: TemplateName;
  readonly args: readonly unknown[];
  /** The labels of the template's arrow links, in order. */
  readonly labels: readonly string[];
}

/** The demo's editorial split, its link worded as given in both languages. */
function editorialWith(link: string, lang: Lang): readonly unknown[] {
  const [options] = fixtureArgs("editorial", lang, "image left, text bottom-aligned, with a link");
  if (typeof options !== "object" || options === null) throw new Error("The editorial fixture has no options object");
  return [{ ...options, link: { el: link, en: link } }];
}

function cases(lang: Lang): readonly ArrowCase[] {
  const { ds } = MESSAGES[lang];
  const editorialLink = lang === "en" ? "See Loire in the collection" : "Δείτε το Loire στη συλλογή";
  return [
    {
      label: "the products panel: all products, all brands",
      template: "megaMenu",
      args: fixtureArgs("megaMenu", lang, "the products panel"),
      labels: [ds.allProducts, ds.allBrands],
    },
    {
      label: "the info panel: the showroom visit",
      template: "infoPanel",
      args: fixtureArgs("infoPanel", lang, "Dave Cabinet Highline"),
      labels: [ds.visit],
    },
    { label: "the editorial split's link", template: "editorial", args: editorialWith(editorialLink, lang), labels: [editorialLink] },
    { label: "a long Greek label that wraps", template: "editorial", args: editorialWith(LONG_GREEK, lang), labels: [LONG_GREEK] },
  ];
}

describe.each(LANGS)("ArrowLink in %s", (lang) => {
  it.each(cases(lang))("has the markup of $label", ({ template, args, labels }) => {
    const system = [...JSDOM.fragment(renderTemplate(template, ...args)).querySelectorAll("a.ad-arrowlink")].map(
      (link) => link.outerHTML,
    );
    expect(system).toHaveLength(labels.length);
    system.forEach((html, index) => {
      const element = <ArrowLink href="#">{labels[index]}</ArrowLink>;
      expectComponentParity(html, renderReact(element, { locale: lang }), templateWording(lang));
    });
  });
});
