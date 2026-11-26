// Downloads (components/ui/Downloads) against the original's tpl.downloads, in both languages: the preview's two lists
// (a collection's hosted file and two documents sent on request; a model's), then a long Greek title in no stated
// language, and a drawing on request whose size and languages the source does not state, named with characters the
// template escapes. One difference is read on purpose: the original ends a request row's meta line with
// «αποστέλλεται κατόπιν αιτήματος», a promise that the business sends the document, which the content rules keep off
// the site until the owner confirms it (messages/register.json, template:downloads:sentOnRequest). «Αίτημα» already
// offers the request: given the page's enquiry form, it is a link to it (EnquiryAction). No colour or font literal
// appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { Downloads } from "@/components/ui/Downloads";
import register from "../../../messages/register.json";
import {
  demo,
  editMarkup,
  expectComponentParity,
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
import { downloadsProps } from "@/components/ds-preview/demo/props/downloads";

const SENT_ON_REQUEST = register["template:downloads:sentOnRequest"];

/** The address of the one document the demo hosts, the Kore & More journal. */
function hostedUrl(): string {
  const url = (demo.collections[0].downloads ?? []).find((download) => download.status === "available")?.url;
  if (!url) throw new Error("The demo's Pierre Vive hosts no document");
  return url;
}

const stressCalls = (lang: Lang): readonly TemplateCall[] => [
  {
    label: "a long Greek title in no stated language, and a drawing on request of unstated size, escaped",
    args: [
      [
        {
          label: {
            el: "[Μεγάλος ελληνικός τίτλος εγγράφου για έλεγχο αναδίπλωσης: οδηγίες τοποθέτησης για υγρούς χώρους & πισίνες]",
            en: "[A long document title, to check wrapping: installation advice for wet areas & pools]",
          },
          type: "PDF",
          size: "9,4 MB",
          lang: "—",
          source: "Kronos",
          status: "available",
          url: hostedUrl(),
        },
        { label: "Dave Cabinet Highline — 2D <DWG> \"Kover\"", type: "DWG", size: "—", lang: "—", source: "Kronos", status: "request", url: "" },
      ],
      { lang },
    ],
  },
];

/** The ending of a request row's meta line that the site leaves out, in lang. */
const promiseOf = (lang: Lang): string => ` · ${SENT_ON_REQUEST.text[lang]}`;

/** The original's markup with that ending taken off every request row; throws unless each request row ends with it. */
function withoutPromise(html: string, lang: Lang): string {
  const ending = promiseOf(lang);
  return editMarkup(html, (fragment) => {
    const requests = [...fragment.querySelectorAll(".ad-download")].filter((row) => row.querySelector("button.ad-download__action"));
    for (const row of requests) {
      const meta = row.querySelector(".ad-download__meta");
      const text = meta?.textContent ?? "";
      if (!meta || !text.endsWith(ending)) throw new Error(`A request row's meta line does not end with «${ending}»: ${text}`);
      meta.textContent = text.slice(0, -ending.length);
    }
  });
}

describe.each(LANGS)("Downloads in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.downloads(lang), ...stressCalls(lang)])(
    "has tpl.downloads's markup, the unconfirmed promise apart: $label",
    ({ args }) => {
      expectComponentParity(
        withoutPromise(renderTemplate("downloads", ...args), lang),
        renderReact(<Downloads {...downloadsProps(args)} />, { locale: lang }),
        templateWording(lang),
      );
    },
  );

  it("leads each document on request to the page's enquiry form, a link in place of the original design package's button", () => {
    const [collection] = TEMPLATE_FIXTURES.downloads(lang);
    const system = withoutPromise(renderTemplate("downloads", ...collection.args), lang);
    const react = renderReact(<Downloads {...downloadsProps(collection.args)} enquiryHref="#enquiry" />, { locale: lang });
    expectComponentParity(withEnquiryLinks(system, "button.ad-download__action", "#enquiry"), react, templateWording(lang));
  });

  it("leaves out the original design package's promise of sending, which awaits the client's confirmation", () => {
    const [collection] = TEMPLATE_FIXTURES.downloads(lang);
    expect(SENT_ON_REQUEST.action).toBe("confirm");
    expect(renderTemplate("downloads", ...collection.args)).toContain(SENT_ON_REQUEST.text[lang]);
    expect(renderReact(<Downloads {...downloadsProps(collection.args)} />, { locale: lang })).not.toContain(SENT_ON_REQUEST.text[lang]);
  });
});

describe("the Downloads preview", () => {
  it("calls tpl.downloads only as the fixtures do: the collection's list in Greek, the model's in English", () => {
    const lists = [...JSDOM.fragment(renderPreview("Downloads")).querySelectorAll(".ad-downloads")];
    const calls = [TEMPLATE_FIXTURES.downloads("el")[0], TEMPLATE_FIXTURES.downloads("en")[1]];
    expect(lists).toHaveLength(calls.length);
    lists.forEach((list, index) => expectComponentParity(list.outerHTML, renderTemplate("downloads", ...calls[index].args)));
  });
});
