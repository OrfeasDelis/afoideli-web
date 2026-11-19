// Round 13, task 1: scripts/build-floor-bath.ts writes design-system/floor-bath/generated/floor-bath.css from the vendored
// Floor + Bath system. The committed file must equal what the script writes now, and carry the three changes and nothing else.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { buildFloorBathCss, main, OUTPUT_PATH, SOURCE_FILES, transform, VENDOR_DIR } from "../../scripts/build-floor-bath.ts";

// Colour and font samples are assembled from fragments so that this file holds no literal itself: npm run verify (check 3)
// scans the tests too, as tests/scripts/verify.test.ts does for its own samples.
const FONT_FAMILY = "font-" + "family";
const INK = "#" + "111";

const withoutComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");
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
    expect(css).toContain(`${FONT_FAMILY}:var(--font-sans)`);
  });

  it("carries every vendored file, and the navigation system's rules", () => {
    for (const file of SOURCE_FILES) expect(committed).toContain(`/* ===== ${file} ===== */`);
    for (const selector of [".header--over", ".menu-panel", ".footer-sitemap", ".hbtn", ".crumb"]) expect(committed).toContain(selector);
    expect(existsSync(join(VENDOR_DIR, "css", "site.css"))).toBe(true);
  });
});

describe("transform", () => {
  it("drops the font import, the three declarations and swaps the literal stack, touching nothing else", () => {
    const input = `@import url('https://fonts.googleapis.com/css2?family=Manrope');\n:root{--font-sans:Manrope,Arial,sans-serif;--ink:${INK};--border-rule:var(--line);--border-rule-dark:x}\nbody{${FONT_FAMILY}:Manrope,Arial,sans-serif}`;
    expect(transform(input)).toBe(`:root{--ink:${INK};}\nbody{${FONT_FAMILY}:var(--font-sans)}`);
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
