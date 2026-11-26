// InfoPanel's first markup (components/ui/InfoPanel) against the original's tpl.infoPanel, in both languages:
// identity (brand, the model's name as h1, programme and function, the summary with the template's own inline
// spacing), the features as a check list, the finish group with its legend repeating the choice, the actions (the
// primary «Ζητήστε πληροφορίες για Highline», the text save button unsaved, the visit link) and the availability note
// in the brand book's words (messages/register.json, availability). Then a model without programme, without features,
// with more of them, an unavailable finish and a long Greek name; the primary action as a link to the enquiry form;
// and the InfoPanel preview's Greek and English panels. The site's pages reuse the panel's parts rather than the
// panel, which only the component gallery draws. Choosing a finish and saving are compared with the original's
// behaviour in tests/behaviour/info-panel.test.tsx. No colour or font literal appears here: npm run verify scans this
// file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { InfoPanel } from "@/components/ui/InfoPanel";
import {
  byId,
  demo,
  expectComponentParity,
  expectTemplateParity,
  fixtureArgs,
  LANGS,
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
import { infoPanelProps } from "@/components/ds-preview/demo/props/info-panel";

const highline = byId(demo.models, "highline", "model");
const finishes = required(highline.finishes, "highline finishes");
const features = required(highline.features, "highline features");
const trace = required(byId(demo.collections, "pierre-vive", "collection").material?.loire.trace, "pierre-vive material loire trace");

function stress(lang: Lang): readonly TemplateCall[] {
  return [
    { label: "no programme: the function line alone", args: [{ ...highline, programme: null }, { lang }] },
    { label: "no features: the list stays, empty, as the template writes it", args: [{ ...highline, features: [] }, { lang }] },
    {
      label: "three features",
      args: [
        {
          ...highline,
          features: [
            ...features,
            { el: "[Δοκιμή] Δεύτερο χαρακτηριστικό", en: "[Test] A second feature" },
            { el: "[Δοκιμή] Τρίτο «χαρακτηριστικό» & <σημείωση>", en: "[Test] A third \"feature\" & <note>" },
          ],
        },
        { lang },
      ],
    },
    {
      label: "an unavailable finish after the documented one",
      args: [{ ...highline, finishes: [finishes[0], { id: "trace", name: "Trace", swatch: trace.swatch, status: "unavailable" }] }, { lang }],
    },
    {
      label: "a long Greek name with characters the template escapes",
      args: [{ ...highline, name: "Dave Cabinet Επιτοίχιος «Highline» & <Plus> 'Β'" }, { lang }],
    },
  ];
}

describe.each(LANGS)("InfoPanel in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.infoPanel(lang), ...stress(lang)])("has tpl.infoPanel's markup: $label", ({ args }) => {
    expectTemplateParity("infoPanel", args, <InfoPanel {...infoPanelProps(args)} />, lang);
  });

  it("writes the primary action as a link to the enquiry form when the view gives its address", () => {
    const args = fixtureArgs("infoPanel", lang, "Dave Cabinet Highline");
    const system = withEnquiryLinks(renderTemplate("infoPanel", ...args), '[data-ad-enquire="info"]', "#enquiry");
    const element = <InfoPanel {...infoPanelProps(args)} enquiryHref="#enquiry" />;
    expectComponentParity(system, renderReact(element, { locale: lang }), templateWording(lang));
  });

  it("names the model in full in the primary action when the view gives no shorter name", () => {
    const args = fixtureArgs("infoPanel", lang, "Dave Cabinet Highline");
    const html = renderReact(<InfoPanel {...infoPanelProps(args)} actionName={undefined} />, { locale: lang });
    const primary = JSDOM.fragment(html).querySelector(".ad-btn--primary");
    expect(primary?.textContent).toMatch(new RegExp(`${highline.name}$`));
  });

  // A preview's option: on a page whose h1 is its own, the name is a paragraph styled as the h1, so that the page keeps
  // its one h1, as the MobileNav preview's phones write their page title.
  it("names the model in a paragraph styled as the h1 when a preview asks, and changes nothing else", () => {
    const props = infoPanelProps(fixtureArgs("infoPanel", lang, "Dave Cabinet Highline"));
    const asHeading = renderReact(<InfoPanel {...props} />, { locale: lang });
    const asParagraph = renderReact(<InfoPanel {...props} heading="p" />, { locale: lang });
    const name = `class="ad-h1">${highline.name}</`;
    expect(asHeading).toContain(`<h1 ${name}h1>`);
    expect(JSDOM.fragment(asParagraph).querySelector("h1")).toBeNull();
    expect(asParagraph).toBe(asHeading.replace(`<h1 ${name}h1>`, `<p ${name}p>`));
  });
});

describe("the InfoPanel preview", () => {
  it.each(LANGS.map((lang, index) => ({ lang, index })))("has the preview's panel in $lang", ({ lang, index }) => {
    const panels = [...JSDOM.fragment(renderPreview("InfoPanel")).querySelectorAll(".ad-info")];
    expect(panels).toHaveLength(LANGS.length);
    const element = <InfoPanel {...infoPanelProps(fixtureArgs("infoPanel", lang, "Dave Cabinet Highline"))} />;
    expectComponentParity(panels[index]?.outerHTML ?? "", renderReact(element, { locale: lang }), templateWording(lang));
  });
});
