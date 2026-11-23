// lib/format.ts (SITE_PLAN.md 2.11 and CLAUDE.md, Content rules): numbers formatted for the language, Greek with the
// decimal comma and English with the point; units after a non-breaking space; supplier values never rounded.
import { describe, expect, it } from "vitest";
import { NBSP, PRINTED_UNITS, formatDecimal, formatFileSize, formatFixed, formatMeasure, joinUnits, withUnit } from "@/lib/format";
import { nbsp } from "../../scripts/lib/digest/text.ts";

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

// Round 17, wave 9 (the owner's answer of 23 November: "Join them when the page is drawn, for every record"): the one
// definition of a figure and the unit printed after it, which the digest writes its records with (CN-20) and the content
// layer draws every record's values with. Every character a reader sees stays; only that space becomes non-breaking.
describe("joinUnits", () => {
  it("is the digest's own rule, one function", () => {
    expect(nbsp).toBe(joinUnits);
  });

  it.each(PRINTED_UNITS.map((unit) => [unit]))("joins a figure to «%s» printed after it with a space", (unit) => {
    expect(joinUnits(`about 12 ${unit}`)).toBe(`about 12${NBSP}${unit}`);
    expect(joinUnits(`(0,5 ${unit}) and 3 ${unit}.`)).toBe(`(0,5${NBSP}${unit}) and 3${NBSP}${unit}.`);
  });

  it.each([
    ["Ø 300 mm shower head", `Ø 300${NBSP}mm shower head`],
    ["Κεφαλή ντους 370x240 mm, 2 φώτα led", `Κεφαλή ντους 370x240${NBSP}mm, 2 φώτα led`],
    ["έως 9 l/min", `έως 9${NBSP}l/min`],
    ["Πόρτα (πάχους 23 mm): λεπτό πλαίσιο", `Πόρτα (πάχους 23${NBSP}mm): λεπτό πλαίσιο`],
    ["Matte White / Chrome / 30 cm", `Matte White / Chrome / 30${NBSP}cm`],
    ["5x30 cm - 2”x12”", `5x30${NBSP}cm - 2”x12”`],
    ["1350 N", `1350${NBSP}N`],
  ])("joins «%s»", (printed, drawn) => {
    expect(joinUnits(printed)).toBe(drawn);
  });

  it.each([
    ["a unit printed against its figure", "DC 12V, solid 12mm, 48cm"],
    ["a letter or a word that is no unit", "50 02 E903WF, 4 hole mixer, 2 / 3 way, 12 months, 5 bars, 3 Nordic"],
    ["a sign after a unit's letter", "4 N°2"],
    ["a value already joined", `Ø 300${NBSP}mm, 9${NBSP}l/min`],
    ["text with no figure", "Λευκό γυαλιστερό"],
  ])("leaves %s as it is", (_, printed) => {
    expect(joinUnits(printed)).toBe(printed);
  });

  it("changes nothing but the space, and joining twice changes nothing more", () => {
    const printed = "Sigma 8 και 12 cm, 1500 mm Z94120.X, 0,08 % and 2.600 kg/m³";
    const drawn = joinUnits(printed);
    expect(drawn.replaceAll(NBSP, " ")).toBe(printed);
    expect(drawn).toBe(`Sigma 8 και 12${NBSP}cm, 1500${NBSP}mm Z94120.X, 0,08${NBSP}% and 2.600${NBSP}kg/m³`);
    expect(joinUnits(drawn)).toBe(drawn);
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
