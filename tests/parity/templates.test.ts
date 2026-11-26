// The parity harness itself (harness.ts, markup.ts). Every template of the original design package's bundle.js
// renders in jsdom, in Greek and in English, from fixtures built the way the original's component previews call it;
// markup compares by structure; and React output renders inside next-intl with the site's messages, ready to be
// compared with the original's.
// No colour or font literal appears here: npm run verify scans this file too.
import { useTranslations } from "next-intl";
import { createElement, useId, type ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { TEMPLATE_FIXTURES } from "./fixtures.ts";
import {
  afoiDeli,
  expectParity,
  GENERATED_IDS,
  LANGS,
  normalizeHtml,
  renderReact,
  renderTemplate,
  TEMPLATE_NAMES,
  type Lang,
  type TemplateName,
} from "./harness.ts";

/** The templates of the original's bundle.js, written out: the bundle and the harness (TEMPLATE_NAMES) list these alone. */
const SYSTEM_TEMPLATES = [
  "eyebrow", "saveButton", "media", "swatchStrip", "collectionCard", "modelCard", "swatch", "swatchGroup", "pageNav",
  "tabs", "megaMenu", "header", "mobileNav", "searchPanel", "searchDrawer", "filterBar", "filterSheet", "formatRows",
  "explorer", "formatMatrix", "techTable", "specs", "downloads", "shown", "gallery", "scope", "infoPanel", "editorial",
  "modulesSvg", "composition", "enquiryForm", "showroomCard", "footer", "assist", "backlink", "shortlistDrawer", "toast",
];

/**
 * Templates whose fixtures render the same in both languages: formatRows prints sizes, units, codes and supplier
 * badges only, and toast is an empty live region until a behaviour fills it.
 */
const SAME_IN_BOTH_LANGUAGES: readonly TemplateName[] = ["formatRows", "toast"];
const LANGUAGE_DEPENDENT = TEMPLATE_NAMES.filter((name) => !SAME_IN_BOTH_LANGUAGES.includes(name));

/** Every fixture of a template in one language, rendered by the original and normalised with generated ids renamed. */
function renderedFixtures(name: TemplateName, lang: Lang): string {
  const markup = TEMPLATE_FIXTURES[name](lang).map((call) => renderTemplate(name, ...call.args));
  return normalizeHtml(markup.join(""), { generatedIds: GENERATED_IDS });
}

describe("AfoiDeli.tpl in the vendored bundle.js", () => {
  it("holds exactly the 37 templates the tests list, and the harness covers each", () => {
    expect(SYSTEM_TEMPLATES).toHaveLength(37);
    expect(Object.keys(afoiDeli.tpl).sort()).toEqual([...SYSTEM_TEMPLATES].sort());
    expect([...TEMPLATE_NAMES].sort()).toEqual([...SYSTEM_TEMPLATES].sort());
  });

  describe.each(TEMPLATE_NAMES)("%s", (name) => {
    it.each(LANGS)("renders every fixture in %s, without throwing, to markup", (lang) => {
      const calls = TEMPLATE_FIXTURES[name](lang);
      expect(calls.length).toBeGreaterThan(0);
      for (const call of calls) {
        const markup = normalizeHtml(renderTemplate(name, ...call.args));
        expect(markup, `${name} (${lang}): ${call.label}`).toMatch(/^<[a-z]/);
      }
    });
  });

  it.each(LANGUAGE_DEPENDENT)("%s: the fixtures follow the language, so el and en render differently", (name) => {
    expect(renderedFixtures(name, "en")).not.toBe(renderedFixtures(name, "el"));
  });

  it.each(SAME_IN_BOTH_LANGUAGES)("%s: renders the same in el and en", (name) => {
    expect(renderedFixtures(name, "en")).toBe(renderedFixtures(name, "el"));
  });
});

describe("normalizeHtml and expectParity", () => {
  it("compare by structure: attribute and class order, comments, whitespace runs, boolean attributes and character references do not count", () => {
    const system =
      '<div class="ad-card ad-card--collection" data-id="pierre-vive" hidden><!-- card -->' +
      '<p class="ad-card__desc">Όψη   φυσικής\n  πέτρας &amp; Kore&#39;s</p><input type="checkbox" checked></div>';
    const react =
      '<div hidden="" data-id="pierre-vive" class="ad-card--collection  ad-card ad-card">' +
      '<p class="ad-card__desc">Όψη φυσικής πέτρας &amp; Kore&#x27;s</p><input checked="checked" type="checkbox"></div>';
    expect(normalizeHtml(react)).toBe(normalizeHtml(system));
    expect(() => expectParity(system, react)).not.toThrow();
  });

  it("drop whitespace around the fragment and print one node per line", () => {
    expect(normalizeHtml("\n  <p>x</p>\n")).toBe(normalizeHtml("<p>x</p>"));
    expect(normalizeHtml('<ul class="ad-facts"><li>4 χρώματα</li></ul>').split("\n")).toEqual([
      '<ul class="ad-facts">',
      "  <li>",
      '    "4 χρώματα"',
      "  </li>",
      "</ul>",
    ]);
  });

  it("fail on a changed class, with a diff that shows the original design package's line and the React line", () => {
    const system = '<article class="ad-card ad-card--collection"><h3 class="ad-card__name">Kore</h3></article>';
    const react = '<article class="ad-card ad-card--model"><h3 class="ad-card__name">Kore</h3></article>';
    expect(() => expectParity(system, react)).toThrow(
      /- <article class="ad-card ad-card--collection">\n\+ <article class="ad-card ad-card--model">/,
    );
  });

  it("keep every difference a visitor or a browser would notice", () => {
    const pairs: readonly (readonly [string, string])[] = [
      ["<p>6&nbsp;mm</p>", "<p>6 mm</p>"],
      ['<p><span class="ad-badge">Grip</span> <span class="ad-badge">2.0</span></p>', '<p><span class="ad-badge">Grip</span><span class="ad-badge">2.0</span></p>'],
      ['<button type="button" aria-pressed="false">x</button>', '<button type="button" aria-pressed="true">x</button>'],
      ["<ul><li>a</li></ul>", "<ul><li>a</li><li>b</li></ul>"],
      ['<img alt="" src="/a.jpg">', '<img src="/a.jpg">'],
      ["<p>Noble</p>", "<p>Ancienne</p>"],
    ];
    for (const [a, b] of pairs) expect(normalizeHtml(a), `${a} against ${b}`).not.toBe(normalizeHtml(b));
  });

  it("rename generated ids by their links when asked, so two renderings of one template compare equal", () => {
    const [call] = TEMPLATE_FIXTURES.swatchGroup("el");
    const first = renderTemplate("swatchGroup", ...call.args);
    const second = renderTemplate("swatchGroup", ...call.args);
    expect(first).not.toBe(second);
    expect(() => expectParity(first, second)).toThrow();
    expect(() => expectParity(first, second, { generatedIds: GENERATED_IDS })).not.toThrow();
  });

  it("match React's useId to the original design package's uid() only where the links agree, and never rename a fixed id", () => {
    function Group(): ReactElement {
      const id = useId();
      return createElement(
        "fieldset",
        null,
        createElement("legend", { id }, "x"),
        createElement("div", { role: "radiogroup", "aria-labelledby": id }),
      );
    }
    const react = renderReact(createElement(Group), { locale: "el" });
    const options = { generatedIds: GENERATED_IDS };
    const system = '<fieldset><legend id="sw-7">x</legend><div role="radiogroup" aria-labelledby="sw-7"></div></fieldset>';
    const broken = '<fieldset><legend id="sw-7">x</legend><div role="radiogroup" aria-labelledby="sw-8"></div></fieldset>';
    expect(() => expectParity(system, react, options)).not.toThrow();
    expect(() => expectParity(broken, react, options)).toThrow();
    expect(() => expectParity('<a href="#main">x</a>', '<a href="#content">x</a>', options)).toThrow();
  });
});

describe("renderReact", () => {
  function SearchWord(): ReactElement {
    const t = useTranslations("ds");
    return createElement("p", { className: "ad-eyebrow" }, t("search"));
  }

  function MissingWord(): ReactElement {
    const t = useTranslations("ds");
    return createElement("p", null, t("noSuchKey"));
  }

  it("renders inside next-intl with the page language's messages", () => {
    expect(renderReact(createElement(SearchWord), { locale: "el" })).toBe('<p class="ad-eyebrow">Αναζήτηση</p>');
    expect(renderReact(createElement(SearchWord), { locale: "en" })).toBe('<p class="ad-eyebrow">Search</p>');
  });

  it("fails loudly on a message that does not exist", () => {
    expect(() => renderReact(createElement(MissingWord), { locale: "el" })).toThrow(/noSuchKey/);
  });

  it.each(LANGS)("gives markup that expectParity compares with a template of the original design package (eyebrow, %s)", (lang) => {
    const [call] = TEMPLATE_FIXTURES.eyebrow(lang);
    const [text] = call.args;
    expect(typeof text).toBe("string");
    const react = renderReact(createElement("p", { className: "ad-eyebrow" }, String(text)), { locale: lang });
    expect(() => expectParity(renderTemplate("eyebrow", ...call.args), react)).not.toThrow();
  });
});
