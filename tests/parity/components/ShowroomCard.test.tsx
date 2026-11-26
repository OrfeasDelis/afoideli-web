// ShowroomCard (components/ui/ShowroomCard) against the original's tpl.showroomCard, in both languages: the demo's two
// showrooms (Kolonaki closed on Saturdays), then a long Greek name and address, lines written in Greek only, and a
// single phone and day; then the booking action as the site writes it, a link to the enquiry form where the original
// writes a button that only its behaviour wires; and the preview, which shows the two fixtures. No colour or font
// literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { ShowroomCard } from "@/components/ui/ShowroomCard";
import {
  demo,
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  renderPreview,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  withEnquiryLinks,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { showroomCardProps } from "@/components/ds-preview/demo/props/showroom-card";

const [peristeri, kolonaki] = demo.showrooms;

/** Where «Κλείστε ραντεβού» leads from a page without its own form: the contact form, preset. */
const ENQUIRY_HREF = "/contact?type=showroom&showroom=peristeri#enquiry";

/** Beyond the demo's two showrooms: long Greek lines, lines in Greek only, and the fewest lines a card can have. */
function stressCalls(lang: Lang): readonly TemplateCall[] {
  return [
    {
      label: "a long Greek name and long address lines",
      args: [
        {
          ...peristeri,
          id: "long-greek",
          name: { el: "Showroom με πολύ μεγάλο όνομα για έλεγχο αναδίπλωσης στην κάρτα", en: "A showroom with a very long name to test wrapping" },
          address: {
            el: ["Οδός με πολύ μεγάλο όνομα για έλεγχο αναδίπλωσης 196", "121 34 Περιστέρι"],
            en: ["196 A street with a very long name to test wrapping", "Peristeri 121 34"],
          },
        },
        { lang },
      ],
    },
    {
      label: "lines in Greek only, which an English page shows as they are",
      args: [
        {
          ...kolonaki,
          id: "greek-only",
          name: { el: kolonaki.name.el },
          address: { el: kolonaki.address.el },
          hours: kolonaki.hours.map((line) => ({ el: line.el, en: "", t: line.t })),
        },
        { lang },
      ],
    },
    {
      label: "one phone and one line of hours",
      args: [{ ...peristeri, id: "one-phone", phones: peristeri.phones.slice(0, 1), hours: peristeri.hours.slice(0, 1) }, { lang }],
    },
  ];
}

describe("the ShowroomCard preview", () => {
  it("shows the demo's two showrooms, as the template fixtures render them", () => {
    const cards = [...JSDOM.fragment(renderPreview("ShowroomCard")).querySelectorAll(".ad-showroom")];
    const fixtures = TEMPLATE_FIXTURES.showroomCard("el");
    expect(cards).toHaveLength(fixtures.length);
    cards.forEach((card, index) => expectComponentParity(card.outerHTML, renderTemplate("showroomCard", ...fixtures[index].args)));
  });
});

describe.each(LANGS)("ShowroomCard in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.showroomCard(lang), ...stressCalls(lang)])("has tpl.showroomCard's markup: $label", ({ args }) => {
    expectTemplateParity("showroomCard", args, <ShowroomCard {...showroomCardProps(args)} />, lang);
  });

  it("books a visit through a link to the enquiry form, in place of the original design package's button", () => {
    const [{ args }] = TEMPLATE_FIXTURES.showroomCard(lang);
    const system = withEnquiryLinks(renderTemplate("showroomCard", ...args), "button.ad-btn", ENQUIRY_HREF);
    const react = renderReact(<ShowroomCard {...showroomCardProps(args)} enquiryHref={ENQUIRY_HREF} />, { locale: lang });
    expectComponentParity(system, react, templateWording(lang));
  });
});
