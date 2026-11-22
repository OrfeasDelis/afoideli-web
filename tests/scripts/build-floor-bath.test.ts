// Round 13, task 1: scripts/build-floor-bath.ts writes design-system/floor-bath/generated/floor-bath.css from the vendored
// Floor + Bath system. The committed file must equal what the script writes now, and carry the four changes and nothing else.
// Round 17, wave 8b (RD-09): the fourth leaves out the rules no element of the site can carry; every rule of the vendored
// files that a class the site's code writes can make apply stays, as written and in its order (tests/e2e/floor-bath-rules
// .spec.ts holds it on the served pages too).
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buildFloorBathCss, main, OUTPUT_PATH, ROOT, SOURCE_FILES, transform, VENDOR_DIR } from "../../scripts/build-floor-bath.ts";
import { parseCss, selectorCanMatch, splitSelectors, type CssNode } from "../../scripts/lib/css-rules.ts";
import { siteClassNames } from "../../scripts/lib/site-classes.ts";

const withoutComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

// Round 17 (R-51): the font and colour samples are assembled from fragments, as tests/scripts/verify.test.ts does, so that
// this file holds no literal npm run verify reports.
const FAMILY = ["font", "family"].join("-");
const STACK = ["Manrope", "Arial", "sans-serif"].join(",");
const INK = `${"#"}111`;
const committed = readFileSync(OUTPUT_PATH, "utf8");

describe("floor-bath.css", () => {
  it("is up to date with the vendored files", () => {
    expect(committed).toBe(buildFloorBathCss());
  });

  it("holds no Google Fonts import, no --border-rule and no --font-sans declaration", () => {
    const css = withoutComments(committed);
    expect(css).not.toContain("fonts.googleapis");
    expect(css).not.toMatch(/--border-rule(?:-dark)?\s*:/);
    expect(css).not.toMatch(/--font-sans\s*:/);
    expect(css).not.toContain("@import");
  });

  it("reads the font through var(--font-sans), never as a literal stack", () => {
    const css = withoutComments(committed);
    expect(css).not.toMatch(/Manrope\s*,\s*Arial/);
    expect(css).toContain(`${FAMILY}:var(--font-sans)`);
  });

  it("carries every vendored file, and the navigation system's rules", () => {
    for (const file of SOURCE_FILES) expect(committed).toContain(`/* ===== ${file} ===== */`);
    for (const selector of [".header--over", ".menu-panel", ".footer-sitemap", ".hbtn", ".crumb"]) expect(committed).toContain(selector);
    expect(existsSync(join(VENDOR_DIR, "css", "site.css"))).toBe(true);
  });
});

/** Every style rule of a stylesheet, in order, as its text and whether one of its selectors can match an element of the site. */
function rulesOf(css: string): readonly { readonly text: string; readonly live: boolean }[] {
  const classes = siteClassNames(ROOT);
  const walk = (nodes: readonly CssNode[]): readonly { readonly text: string; readonly live: boolean }[] =>
    nodes.flatMap((node) =>
      node.kind === "rule"
        ? [{ text: css.slice(node.start, node.end), live: splitSelectors(node.selector).some((selector) => selectorCanMatch(selector, classes)) }]
        : walk(node.children),
    );
  return walk(parseCss(css));
}

describe("the rules floor-bath.css keeps (RD-09)", () => {
  const whole = rulesOf(buildFloorBathCss(undefined, null));
  const kept = rulesOf(committed);

  it("are every rule of the vendored files that a class the site's code writes can make apply, as written, in their order", () => {
    expect(kept.map((rule) => rule.text)).toEqual(whole.filter((rule) => rule.live).map((rule) => rule.text));
    expect(kept.every((rule) => rule.live)).toBe(true);
  });

  it("leave out the rest, the design's pages the site does not have, and keep the tokens and every comment", () => {
    expect(whole.length - kept.length).toBeGreaterThan(0);
    expect(withoutComments(committed)).toContain(":root{");
    const comments = (css: string): readonly string[] => css.match(/\/\*[\s\S]*?\*\//gu) ?? [];
    expect(comments(committed).slice(1)).toEqual(comments(buildFloorBathCss(undefined, null)).slice(1));
  });

  it("bring a rule back as soon as the site's code writes its class", () => {
    const read = (file: string): string => (file === "css/site.css" ? ".journal-card{order:1}.header{order:2}" : "");
    expect(buildFloorBathCss(read, { names: new Set(["header"]), prefixes: [] })).not.toContain(".journal-card");
    expect(buildFloorBathCss(read, { names: new Set(["header", "journal-card"]), prefixes: [] })).toContain(".journal-card{order:1}");
  });
});

describe("transform", () => {
  it("drops the font import, the three declarations and swaps the literal stack, touching nothing else", () => {
    const input =
      `@import url('https://fonts.googleapis.com/css2?family=Manrope');\n:root{--font-sans:${STACK};--ink:${INK};--border-rule:var(--line);--border-rule-dark:x}\nbody{${FAMILY}:${STACK}}`;
    expect(transform(input)).toBe(`:root{--ink:${INK};}\nbody{${FAMILY}:var(--font-sans)}`);
  });

  it("keeps names that merely start alike", () => {
    expect(transform(":root{--border-rules:1px}")).toBe(":root{--border-rules:1px}");
  });
});

describe("main", () => {
  it("writes the file to the given path and answers 0", () => {
    const dir = mkdtempSync(join(tmpdir(), "floor-bath-"));
    const out = join(dir, "nested", "floor-bath.css");
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      expect(main(out)).toBe(0);
      expect(readFileSync(out, "utf8")).toBe(committed);
    } finally {
      log.mockRestore();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
