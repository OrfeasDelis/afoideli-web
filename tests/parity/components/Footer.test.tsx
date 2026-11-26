// Footer (components/ui/Footer) against the original's tpl.footer, in both languages: the original's footer with the
// demo's content, every value of it passed as a prop; then the footer as the site renders it: the footer line a
// [PLACEHOLDER], since the original's line states a founding year the owner has not confirmed, no social, privacy or
// cookies link while the site has none, and each showroom's name linked to its page; and the preview, which shows the
// two fixtures. No colour or font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { Footer, type FooterProps } from "@/components/ui/Footer";
import {
  demo,
  expectComponentParity,
  expectTemplateParity,
  LANGS,
  localize,
  renderPreview,
  renderReact,
  renderTemplate,
  systemWord,
  TEMPLATE_FIXTURES,
  templateWording,
  type Lang,
} from "../component-parity.ts";
import { footerProps } from "@/components/ds-preview/demo/props/footer";

/** The seed's footer line: a labelled placeholder in both languages. */
const PLACEHOLDER_LINE = { el: "[PLACEHOLDER] Γραμμή υποσέλιδου, μία πρόταση", en: "[PLACEHOLDER] Footer line, one sentence" };

/** A showroom's page, where the site links the showroom's name in the footer. */
const showroomPage = (id: string): string => `/showrooms/${id}`;

/** The markup with `part` replaced; fails unless `part` occurs in it exactly once. */
function replaceOnce(html: string, part: string, by = ""): string {
  const pieces = html.split(part);
  if (pieces.length !== 2) throw new Error(`«${part}» occurs ${pieces.length - 1} times in the system's footer, not once`);
  return pieces.join(by);
}

/** The site's footer: the original's props with the placeholder line, without what the site lacks, names linked. */
function siteProps(lang: Lang): FooterProps {
  const props = footerProps([{ lang }]);
  return {
    ...props,
    line: PLACEHOLDER_LINE[lang],
    social: undefined,
    privacyHref: undefined,
    cookiesHref: undefined,
    showrooms: props.showrooms.map((showroom, index) => ({ ...showroom, href: showroomPage(demo.showrooms[index].id) })),
  };
}

/** The original's footer with exactly the site's changes made to it, as markup. */
function siteMarkup(lang: Lang): string {
  const system = renderTemplate("footer", { lang });
  const legal = ` · <a href="#">${systemWord(lang, "privacy")}</a> · <a href="#">${systemWord(lang, "cookies")}</a>`;
  const changes: readonly (readonly [string, string])[] = [
    [`>${footerProps([{ lang }]).line}<`, `>${PLACEHOLDER_LINE[lang]}<`],
    ['<li><a href="#">Facebook</a></li><li><a href="#">Instagram</a></li>', ""],
    [legal, ""],
    ...demo.showrooms.map((showroom): readonly [string, string] => {
      const name = localize(showroom.name, lang);
      return [`<strong>${name}</strong>`, `<strong><a href="${showroomPage(showroom.id)}">${name}</a></strong>`];
    }),
  ];
  return changes.reduce((html, [part, by]) => replaceOnce(html, part, by), system);
}

describe("the Footer preview", () => {
  it("shows tpl.footer in Greek, then in English at 390px, as the template fixtures render them", () => {
    const footers = [...JSDOM.fragment(renderPreview("Footer")).querySelectorAll("footer.ad-footer")];
    expect(footers).toHaveLength(LANGS.length);
    footers.forEach((footer, index) => expectComponentParity(footer.outerHTML, renderTemplate("footer", { lang: LANGS[index] })));
  });
});

describe.each(LANGS)("Footer in %s", (lang) => {
  it.each(TEMPLATE_FIXTURES.footer(lang))("has tpl.footer's markup: $label", ({ args }) => {
    expectTemplateParity("footer", args, <Footer {...footerProps(args)} />, lang);
  });

  it("is the original design package's footer with the site's line, without what the site lacks, each showroom linked to its page", () => {
    expectComponentParity(siteMarkup(lang), renderReact(<Footer {...siteProps(lang)} />, { locale: lang }), templateWording(lang));
  });
});
