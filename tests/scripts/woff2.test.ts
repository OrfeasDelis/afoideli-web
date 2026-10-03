import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { decodeWoff2Tables, inspectWoff2, makeCmapLookup, MONOTONIC_GREEK } from "../../scripts/lib/woff2.ts";

const FONTS = join(import.meta.dirname, "..", "..", "design-system", "vendor", "fonts");
const font = (weight: number): Buffer => readFileSync(join(FONTS, `Manrope-${weight}.woff2`));

describe("WOFF2 reader", () => {
  it("decodes the table directory of a vendored Manrope file", () => {
    const tables = decodeWoff2Tables(font(400));
    expect([...tables.keys()]).toEqual(expect.arrayContaining(["cmap", "GSUB", "glyf", "head"]));
  });

  it.each([300, 400, 500, 600, 700])("finds every monotonic Greek letter, the figures and tnum in weight %i", (weight) => {
    const report = inspectWoff2(font(weight));
    expect(report.missingGreek).toEqual([]);
    expect(report.missingDigits).toEqual([]);
    expect(report.hasTabularFigures).toBe(true);
  });

  it("returns no glyph for a code point the font does not cover", () => {
    const cmap = decodeWoff2Tables(font(400)).get("cmap");
    expect(cmap).toBeDefined();
    const glyphFor = makeCmapLookup(cmap as Buffer);
    expect(glyphFor(0x4e00)).toBe(0);
    expect(glyphFor(0x03ce)).toBeGreaterThan(0);
  });

  it("checks 69 monotonic Greek code points", () => {
    expect(MONOTONIC_GREEK).toHaveLength(69);
    expect(MONOTONIC_GREEK).not.toContain(0x03a2);
  });

  it("rejects a file that is not WOFF2", () => {
    const notAFont = Buffer.alloc(64, 0x41);
    expect(() => decodeWoff2Tables(notAFont)).toThrow("Not a WOFF2 file");
  });
});
