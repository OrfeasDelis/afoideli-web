// Step 1.7: Logo and LogoZone. The system has no logo template: the logo is compared with the header's link home and
// the footer's image that tpl.header and tpl.footer write, in both languages, and the logo block with every cell of
// the Logo preview and its clear-space figure. The lockup follows the page's language, so each preview cell is
// rendered in the language it names and must differ in the other one. The brand book's sizes are checked against
// their tokens: the header's display width (size-logo-header) and the smallest width (size-logo-min). No colour or
// font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { Logo, LOGO_DISPLAY_SIZE, LOGO_MIN_WIDTH, LogoZone, type LogoGround } from "@/components/ds/Logo";
import { lockupFor } from "@/components/ds/Logo/lockups";
import {
  expectComponentParity,
  LANGS,
  MESSAGES,
  previewCell,
  previewCells,
  renderPreview,
  renderReact,
  renderTemplate,
  TEMPLATE_FIXTURES,
  templateWording,
  tokenValue,
  type Lang,
} from "../component-parity.ts";

interface ZoneCase {
  /** The preview cell's label. */
  readonly label: string;
  /** The language whose lockup the cell shows. */
  readonly lang: Lang;
  readonly ground: LogoGround;
  /** The width the preview gives the logo, in pixels. */
  readonly width: number;
}

/** The Logo preview's cells: the four lockups (the Latin one narrower, at the same height), then three widths. */
const PREVIEW_CASES: readonly ZoneCase[] = [
  { label: "Greek, ink on paper (default on GR pages)", lang: "el", ground: "light", width: 280 },
  { label: "Latin, ink on paper (EN pages)", lang: "en", ground: "light", width: 266 },
  { label: "Greek, paper on ink", lang: "el", ground: "ink", width: 280 },
  { label: "Latin, paper on ink", lang: "en", ground: "ink", width: 266 },
  { label: "168px · desktop header", lang: "el", ground: "light", width: 168 },
  { label: "136px · mobile header", lang: "el", ground: "light", width: 136 },
  { label: "128px · digital minimum", lang: "el", ground: "light", width: 128 },
];

const OTHER: Readonly<Record<Lang, Lang>> = { el: "en", en: "el" };

/** The one element a template's markup holds for selector. */
function templateElement(html: string, selector: string): string {
  const found = [...JSDOM.fragment(html).querySelectorAll(selector)];
  if (found.length !== 1) throw new Error(`${found.length} elements match ${selector}`);
  return found[0].outerHTML;
}

describe("the Logo preview", () => {
  it("is covered cell by cell, each case naming one cell", () => {
    const cells = previewCells("Logo");
    expect(new Set(PREVIEW_CASES.map(({ label }) => previewCell(cells, label)))).toHaveProperty("size", cells.length);
  });

  it.each(PREVIEW_CASES)("$label is the logo block in its language's lockup, and not in the other's", ({ label, lang, ground, width }) => {
    const cell = previewCell(previewCells("Logo"), label).html;
    expectComponentParity(cell, renderReact(<LogoZone ground={ground} width={width} />, { locale: lang }));
    expect(() => expectComponentParity(cell, renderReact(<LogoZone ground={ground} width={width} />, { locale: OTHER[lang] }))).toThrow();
  });

  it("draws the clear space with the preview's guide: X is 0.35 of the logo's height", () => {
    const guide = JSDOM.fragment(renderPreview("Logo")).querySelector(".ad-logo-zone--guide");
    // The preview's own figures: a 360px logo, its height at the Greek lockup's ratio, and X from it.
    const width = 360;
    const clearSpace = Math.round((width / 4.052) * 0.354);
    const element = <LogoZone width={width} clearSpace={clearSpace} guide />;
    expectComponentParity(guide?.outerHTML ?? "", renderReact(element, { locale: "el" }));
  });
});

describe.each(LANGS)("Logo in %s", (lang) => {
  it("is the header's link home, as tpl.header writes it: named by the link, its image decorative", () => {
    const [call] = TEMPLATE_FIXTURES.header(lang);
    const system = templateElement(renderTemplate("header", ...call.args), "a.ad-header__logo");
    const element = <Logo href="#" className="ad-header__logo" />;
    expectComponentParity(system, renderReact(element, { locale: lang }), templateWording(lang));
  });

  it("is the footer's paper lockup on ink, as tpl.footer writes it: an image named by the lockup's text", () => {
    const [call] = TEMPLATE_FIXTURES.footer(lang);
    const system = templateElement(renderTemplate("footer", ...call.args), ".ad-footer__brand > img");
    expectComponentParity(system, renderReact(<Logo ground="ink" />, { locale: lang }), templateWording(lang));
  });

  it("names the link home from messages and leaves the image inside it without alt text", () => {
    const link = JSDOM.fragment(renderReact(<Logo href="/" className="ad-header__logo" />, { locale: lang })).firstElementChild;
    expect(link?.getAttribute("aria-label")).toBe(MESSAGES[lang].tpl.header.logoLabel);
    expect(link?.getAttribute("href")).toBe("/");
    expect(link?.querySelector("img")?.getAttribute("alt")).toBe("");
    const image = JSDOM.fragment(renderReact(<Logo />, { locale: lang })).firstElementChild;
    expect(image?.getAttribute("alt")).toBe(MESSAGES[lang].tpl.footer.logoAlt);
  });
});

describe("the logo's sizes and lockups", () => {
  it("write the header's display width, size-logo-header, as the templates do", () => {
    expect(`${LOGO_DISPLAY_SIZE.width}px`).toBe(tokenValue("size-logo-header"));
  });

  it("are never below size-logo-min, where the light top line breaks up", () => {
    expect(`${LOGO_MIN_WIDTH}px`).toBe(tokenValue("size-logo-min"));
    expect(() => renderReact(<LogoZone width={LOGO_MIN_WIDTH - 1} />, { locale: "el" })).toThrow(/size-logo-min/);
  });

  it("exist for each of the site's languages and no other", () => {
    expect(lockupFor("el", "light")).not.toEqual(lockupFor("en", "light"));
    expect(lockupFor("el", "light")).not.toEqual(lockupFor("el", "ink"));
    expect(() => lockupFor("fr", "light")).toThrow(/fr/);
  });
});
