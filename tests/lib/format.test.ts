// lib/format.ts (SITE_PLAN.md 2.11 and CLAUDE.md, Content rules): numbers formatted for the language, Greek with the
// decimal comma and English with the point; units after a non-breaking space; supplier values never rounded.
import { describe, expect, it } from "vitest";
import { NBSP, formatDecimal, formatFileSize, formatFixed, formatMeasure, withUnit } from "@/lib/format";

describe("formatDecimal", () => {
  it("writes the decimal comma in Greek and the point in English", () => {
    expect(formatDecimal(8.5, "el")).toBe("8,5");
    expect(formatDecimal(8.5, "en")).toBe("8.5");
    expect(formatDecimal(6, "el")).toBe("6");
    expect(formatDecimal(-1.5, "el")).toBe("-1,5");
  });

  it("never rounds and never groups thousands", () => {
    expect(formatDecimal(8.25, "el")).toBe("8,25");
    expect(formatDecimal(0.08, "en")).toBe("0.08");
    expect(formatDecimal(1234.5, "el")).toBe("1234,5");
    expect(formatDecimal(0.1 + 0.2, "en")).toBe(String(0.1 + 0.2));
  });

  it("refuses what is not a finite number", () => {
    expect(() => formatDecimal(Number.NaN, "el")).toThrow(RangeError);
    expect(() => formatDecimal(Number.POSITIVE_INFINITY, "en")).toThrow(RangeError);
  });
});

describe("formatFixed", () => {
  it("writes a computed value with the digits asked for, in the language's notation", () => {
    expect(formatFixed(1.25, 1, "el")).toBe("1,3");
    expect(formatFixed(1.25, 1, "en")).toBe("1.3");
    expect(formatFixed(2, 1, "el")).toBe("2,0");
    expect(formatFixed(2, 1, "en")).toBe("2.0");
    expect(formatFixed(0.04, 1, "en")).toBe("0.0");
  });

  it("refuses what is not a finite number", () => {
    expect(() => formatFixed(Number.NaN, 1, "el")).toThrow(RangeError);
  });
});

describe("units", () => {
  it("follow the value after a non-breaking space", () => {
    expect(NBSP).toBe(" ");
    expect(formatMeasure(6, "mm", "el")).toBe("6 mm");
    expect(formatMeasure(8.5, "mm", "el")).toBe("8,5 mm");
    expect(formatMeasure(8.5, "mm", "en")).toBe("8.5 mm");
    expect(withUnit("120×280", "cm")).toBe("120×280 cm");
  });
});

describe("formatFileSize", () => {
  it("writes kilobytes below one megabyte and megabytes with one decimal above, in the language's notation", () => {
    expect(formatFileSize(850_000, "el")).toBe("850 kB");
    expect(formatFileSize(1, "en")).toBe("1 kB");
    expect(formatFileSize(9_400_000, "el")).toBe("9,4 MB");
    expect(formatFileSize(9_400_000, "en")).toBe("9.4 MB");
    expect(formatFileSize(999_600, "el")).toBe("1,0 MB");
    expect(formatFileSize(23_200_000, "en")).toBe("23.2 MB");
  });

  it("refuses a size that is not a positive number of bytes", () => {
    expect(() => formatFileSize(0, "el")).toThrow(RangeError);
    expect(() => formatFileSize(-5, "en")).toThrow(RangeError);
  });
});
