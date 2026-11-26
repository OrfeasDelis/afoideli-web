// EditorialSplit (components/ui/EditorialSplit) against the original's tpl.editorial, in both languages: the
// preview's two splits (image left, with its «Στη φωτογραφία» list and an arrow link; reverse, with English copy only,
// on a pool), then the product page's detail split (4:5 by the owner's choice, where the original's split is 3:2)
// with a missing image and a long Greek title, and a reverse, positioned split whose list has rows without a size, a
// role the dictionary lacks and names the template escapes. Editorial photographs always cover their frame, so no
// isolated image applies. One reading: tpl.editorial gives tpl.media no label, so the original's missing image reads
// «Εικόνα σε αναμονή» on English pages too, while the site writes the page's language ("Image pending"); in English
// that Greek label reads as messages/en.json words it (unlabelledMediaWording). No colour or font literal appears here:
// npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { EditorialSplit } from "@/components/ui/EditorialSplit";
import {
  demo,
  expectComponentParity,
  LANGS,
  MESSAGES,
  renderPreview,
  renderReact,
  renderTemplate,
  required,
  systemWord,
  TEMPLATE_FIXTURES,
  unlabelledMediaWording,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { editorialProps } from "@/components/ds-preview/demo/props/editorial";

function stressCalls(lang: Lang): readonly TemplateCall[] {
  const bath = required(demo.collections[0].media.bath, "pierre-vive media.bath");
  return [
    {
      label: "the detail split: 4:5, a missing image, a long Greek title, no list and no link",
      args: [
        {
          lang,
          image: { src: "", alt: { el: "", en: "" } },
          eyebrow: { el: "Η λεπτομέρεια", en: "The detail" },
          title: {
            el: "Ένας πολύ μεγάλος ελληνικός τίτλος για έλεγχο αναδίπλωσης σε τρεις ή περισσότερες γραμμές",
            en: "A long title, to check that it wraps over three lines or more",
          },
          body: { el: "Δοκιμή χωρίς εικόνα: η διάταξη δεν σπάει.", en: "No image: the layout holds." },
          ratio: "ad-media--4x5",
        },
      ],
    },
    {
      label: "reverse, positioned, with a link; rows without a size, a role the dictionary lacks, escaped names",
      args: [
        {
          lang,
          reverse: true,
          image: bath,
          eyebrow: { el: "Pierre Vive σε μπάνιο", en: "Pierre Vive in a bathroom" },
          title: { el: "Brionne Noble σε τοίχους, δάπεδο & νιπτήρα", en: "Brionne Noble on walls, floor & washbasin" },
          body: {
            el: "Δοκιμή: σειρές χωρίς μέγεθος και ένας ρόλος που το λεξικό δεν έχει.",
            en: "A test: rows without a size, and a role the dictionary lacks.",
          },
          ratio: "ad-media--3x2",
          pos: "50% 40%",
          shown: [...bath.shown, ["mirror", "Specchio «Kover» & <Bath>", ""]],
          link: { el: "Δείτε το Brionne στη συλλογή", en: "See Brionne in the collection" },
        },
      ],
    },
  ];
}

describe.each(LANGS)("EditorialSplit in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.editorial(lang), ...stressCalls(lang)])("has tpl.editorial's markup: $label", ({ args }) => {
    expectComponentParity(
      renderTemplate("editorial", ...args),
      renderReact(<EditorialSplit {...editorialProps(args)} />, { locale: lang }),
      unlabelledMediaWording(lang),
    );
  });
});

describe("EditorialSplit's missing image", () => {
  it("is labelled in the page's language, where the template writes Greek on English pages", () => {
    const [detail] = stressCalls("en");
    const greek = systemWord("el", "imagePending");
    const react = renderReact(<EditorialSplit {...editorialProps(detail.args)} />, { locale: "en" });
    expect(renderTemplate("editorial", ...detail.args)).toContain(greek);
    expect(react).toContain(MESSAGES.en.ds.imagePending);
    expect(react).not.toContain(greek);
  });
});

describe("EditorialSplit where the site's content goes beyond the template's", () => {
  it("draws no eyebrow, and so no lead rule, for a block without one", () => {
    const html = renderReact(<EditorialSplit image={null} title="[Τίτλος]" body="[Κείμενο]" />, { locale: "el" });
    const text = JSDOM.fragment(html).querySelector(".ad-editorial__text");
    expect(text?.querySelector(".ad-eyebrow")).toBeNull();
    expect(text?.firstElementChild?.matches("h2.ad-h2")).toBe(true);
  });

  it("names a product without a link when the view has no page for it", () => {
    const html = renderReact(
      <EditorialSplit
        image={null}
        title="[Τίτλος]"
        body="[Κείμενο]"
        shown={[{ role: "wall", product: "Pierre Vive Loire Noble", size: "120×280" }]}
      />,
      { locale: "el" },
    );
    const row = JSDOM.fragment(html).querySelector(".ad-shown li");
    expect(row?.querySelector("a")).toBeNull();
    expect([...(row?.children ?? [])].map((cell) => cell.textContent)).toEqual(["Τοίχος", "Pierre Vive Loire Noble 120×280"]);
  });
});

describe("the EditorialSplit preview", () => {
  it("calls tpl.editorial only as the fixtures do: the Greek split, then the English reverse", () => {
    const splits = [...JSDOM.fragment(renderPreview("EditorialSplit")).querySelectorAll(".ad-editorial")];
    const calls = [TEMPLATE_FIXTURES.editorial("el")[0], TEMPLATE_FIXTURES.editorial("en")[1]];
    expect(splits).toHaveLength(calls.length);
    splits.forEach((split, index) => expectComponentParity(split.outerHTML, renderTemplate("editorial", ...calls[index].args)));
  });
});
