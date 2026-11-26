// The FilterBar preview page (components/ds-preview/pages/FilterBarPreview.tsx) beside the original design package's
// own preview (design-system/vendor/components/FilterBar/preview.html, run in jsdom after bundle.js), in both languages.
// The page holds the preview's five demonstrations in its order, titled as the preview titles them, each with the gap
// the preview writes above it as the spacing token of that size, since the site writes no literal spacing. The listing
// footer for long lists, which no component of the library draws, is the preview's own markup, element for element.
// The caption under it keeps the preview's sentence, then says that «Εμφάνιση 24 ακόμη» does nothing on this page, where
// nothing more loads, since every control works or states its limitation next to it. The preview's own copy stays as
// written on both pages: no English of it exists. No colour or font literal appears here: npm run verify scans this
// file too.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { FilterBarPreview } from "@/components/ds-preview/pages/FilterBarPreview";
import { VENDOR_DIR } from "../../scripts/ds-verify.ts";
import { expectComponentParity, LANGS, renderPreview, renderReact } from "../parity/component-parity.ts";

interface SpacingToken {
  readonly name: string;
  readonly value: string;
}

/** The spacing scale (space-1 … space-32) by value, «40px» → var(--space-10); the named spaces share their values. */
const SPACING_SCALE: ReadonlyMap<string, string> = new Map(
  (JSON.parse(readFileSync(join(VENDOR_DIR, "tokens.json"), "utf8")) as { spacing: { tokens: SpacingToken[] } }).spacing.tokens
    .filter(({ name }) => /^space-\d+$/.test(name))
    .map(({ name, value }) => [value, `var(--${name})`]),
);

/** The spacing token of a gap written in pixels; throws for a gap the scale has no token of. */
function spacingToken(pixels: string): string {
  const token = SPACING_SCALE.get(pixels);
  if (token === undefined) throw new Error(`The spacing scale has no token of ${pixels}`);
  return token;
}

/** One declaration of an element's style attribute, as written, or null when it has none. */
function declared(element: Element | null, property: string): string | null {
  const declarations = (element?.getAttribute("style") ?? "").split(";").map((declaration) => declaration.split(":"));
  const found = declarations.find(([name]) => name?.trim() === property);
  return found === undefined ? null : found.slice(1).join(":").trim();
}

interface DemoTitle {
  readonly text: string;
  /** The gap written above the title, or null. */
  readonly above: string | null;
}

function demoTitles(fragment: DocumentFragment): readonly DemoTitle[] {
  return [...fragment.querySelectorAll(".ad-demo-title")].map((title) => ({ text: title.textContent ?? "", above: declared(title, "margin-top") }));
}

const SYSTEM = JSDOM.fragment(renderPreview("FilterBar"));

/** The caption the preview writes under its listing footer. */
const SYSTEM_CAPTION = SYSTEM.querySelector(".ad-listfoot + .ad-caption");

describe.each(LANGS)("the FilterBar preview page in %s", (lang) => {
  const page = (): DocumentFragment => JSDOM.fragment(renderReact(<FilterBarPreview locale={lang} />, { locale: lang }));

  it("holds the preview's five demonstrations in its order, titled as it titles them, with the gap it writes above each", () => {
    const expected = demoTitles(SYSTEM).map(({ text, above }) => ({ text, above: above === null ? null : spacingToken(above) }));
    expect(expected).toHaveLength(5);
    expect(demoTitles(page())).toEqual(expected);
  });

  it("draws the listing footer for long lists as the preview draws it: the count, the progress bar and the button", () => {
    const footers = page().querySelectorAll(".ad-listfoot");
    expect(footers).toHaveLength(1);
    expectComponentParity(SYSTEM.querySelector(".ad-listfoot")?.outerHTML ?? "", footers[0]?.outerHTML ?? "");
  });

  it("captions it as the preview does, then says that its button does nothing on this page", () => {
    const caption = page().querySelector(".ad-listfoot + .ad-caption");
    const button = SYSTEM.querySelector(".ad-listfoot .ad-btn")?.textContent ?? "";
    const systemText = SYSTEM_CAPTION?.textContent ?? "";
    expect(button).toBe("Εμφάνιση 24 ακόμη");
    expect(declared(caption, "margin-top")).toBe(spacingToken(declared(SYSTEM_CAPTION, "margin-top") ?? ""));
    expect(declared(caption, "text-align")).toBe(declared(SYSTEM_CAPTION, "text-align"));
    const text = caption?.textContent ?? "";
    expect(text.startsWith(`${systemText} `)).toBe(true);
    const added = text.slice(systemText.length + 1);
    expect(added).toContain(`«${button}»`);
    expect(added).toMatch(/so here it does nothing\.$/);
  });
});
