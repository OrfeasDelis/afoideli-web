// The Poetica page is an editorial sequence, not a catalogue of finishes: its captions, the one door line under a photograph,
// the sentence on the door types, the width each photograph takes in the content grid, and the old addresses that lead to it.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { compositionHref, isCompositionCollection } from "@/components/prototype/nav";
import { compositionCaption, doorLine, doorTypeNames, materialsText, photoWidth } from "@/components/prototype/poetica-editorial";

describe("compositionCaption", () => {
  it("names the composition and its type as printed, in sentence case after the dash", () => {
    expect(compositionCaption("Poetica 1", "Σύνθεση με νησίδα")).toBe("Poetica 1 — σύνθεση με νησίδα");
  });
});

describe("doorLine", () => {
  const type = "Γωνιακή σύνθεση";
  it("keeps what the summary says after the type, with a capital", () => {
    expect(doorLine(`${type}, ξύλινες πόρτες με πλαίσιο Rice Ash και ματ λακαρισμένες πόρτες με εφέ περλέ Perlage`, type)).toBe(
      "Ξύλινες πόρτες με πλαίσιο Rice Ash και ματ λακαρισμένες πόρτες με εφέ περλέ Perlage",
    );
  });
  it("is null when the summary names no door", () => {
    expect(doorLine(type, type)).toBeNull();
    expect(doorLine("Κάτι άλλο", type)).toBeNull();
  });
});

describe("doorTypeNames", () => {
  it("drops the carcass and the thickness, lowercases the first letter and keeps each type once", () => {
    expect(
      doorTypeNames([
        "Πόρτα με ξύλινο πλαίσιο, πάχος 2,3 cm",
        "Σκελετός κουζίνας",
        "Λακαρισμένη πόρτα, πάχος 2,2 cm",
        "Λακαρισμένη πόρτα, πάχος 2,2 cm",
        "Πόρτα Fenix NTM, πάχος 2,2 cm",
      ]),
    ).toEqual(["πόρτα με ξύλινο πλαίσιο", "λακαρισμένη πόρτα", "πόρτα Fenix NTM"]);
  });
});

describe("materialsText", () => {
  const text = materialsText("Poetica", ["πόρτα με ξύλινο πλαίσιο", "πόρτα PET"]);
  it("lists the door types in words and leaves finishes and dimensions to the showroom's designers", () => {
    expect(text).toContain("πόρτα με ξύλινο πλαίσιο· πόρτα PET");
    expect(text).toMatch(/σχεδιαστές του showroom/);
  });
  it("promises nothing the business has not confirmed", () => {
    expect(text).not.toMatch(/εγγύηση|παράδοση|εβδομάδ|ημέρ|τιμή|€/i);
  });
});

describe("photoWidth", () => {
  it("varies the widths of the sequence and repeats them for any length", () => {
    const widths = Array.from({ length: 9 }, (_, index) => photoWidth(index));
    expect(new Set(widths)).toEqual(new Set(["content", "wide", "full"]));
    expect(photoWidth(9)).toBe(photoWidth(0));
    expect(widths.every((width, index) => index === 0 || width !== widths[index - 1])).toBe(true);
  });
});

describe("the old kitchen addresses", () => {
  it("lead to the composition's place on the collection page", () => {
    expect(compositionHref("scavolini-poetica-3-1")).toBe("/collections/scavolini-poetica#scavolini-poetica-3-1");
    expect(isCompositionCollection("scavolini-poetica")).toBe(true);
    expect(isCompositionCollection("fantini-nostromo")).toBe(false);
  });
});
