// The Poetica page is an editorial sequence, not a catalogue of finishes: its captions, the one door line under a
// photograph, the sentence on the door types, the width each photograph takes in the content grid, and the retired
// /kitchens/ addresses that lead to it.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { siteTranslator } from "@/components/pages/messages";
import { compositionHref, isCompositionCategory } from "@/components/pages/compositions";
import { compositionCaption, doorLine, doorTypeNames, materialsText, photoWidth } from "@/components/pages/poetica-editorial";

/** Poetica's colour groups as the record writes them, in each language. */
const poeticaGroups = (locale: "el" | "en"): readonly string[] => {
  const record = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "content", "collections", "scavolini-poetica.json"), "utf8")) as {
    readonly colours: readonly { readonly group?: { readonly el: string; readonly en: string } }[];
  };
  return record.colours.map((colour) => colour.group?.[locale] ?? "");
};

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

  it("reads the English record's groups as it reads the Greek: the structure and the thickness dropped", () => {
    expect(doorTypeNames(["Wooden frame door, 2.3 cm thick", "Kitchen structure", "Lacquered door, 2.2 cm thick", "Fenix NTM door, 2.2 cm thick"])).toEqual([
      "wooden frame door",
      "lacquered door",
      "fenix NTM door",
    ]);
  });

  it("finds as many door types in Poetica's English groups as in its Greek ones", () => {
    const el = doorTypeNames(poeticaGroups("el"));
    expect(el.length).toBeGreaterThan(10);
    expect(doorTypeNames(poeticaGroups("en"))).toHaveLength(el.length);
  });
});

describe("materialsText", () => {
  const text = materialsText("Poetica", ["πόρτα με ξύλινο πλαίσιο", "πόρτα PET"], siteTranslator("el", "site.collection"));
  it("lists the door types in words and leaves finishes and dimensions to the showroom's designers", () => {
    expect(text).toContain("πόρτα με ξύλινο πλαίσιο· πόρτα PET");
    expect(text).toMatch(/σχεδιαστές του showroom/);
  });
  it("promises nothing the business has not confirmed", () => {
    expect(text).not.toMatch(/εγγύηση|παράδοση|εβδομάδ|ημέρ|τιμή|€/i);
  });
  it("says the same in English, leaving finishes and dimensions to the showroom's designers", () => {
    const english = materialsText("Poetica", ["wooden frame door", "PET door"], siteTranslator("en", "site.collection"));
    expect(english).toBe("The Poetica catalogue includes these door types: wooden frame door· PET door. Finishes and dimensions are set together with the showroom's designers.");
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

describe("a kitchen composition's addresses", () => {
  it("lead to the composition's place on the collection page", () => {
    expect(compositionHref("scavolini-poetica", "scavolini-poetica-3-1", "el")).toBe("/collections/scavolini-poetica#scavolini-poetica-3-1");
    expect(compositionHref("scavolini-poetica", "scavolini-poetica-3-1", "en")).toBe("/en/collections/scavolini-poetica#scavolini-poetica-3-1");
    // A composition is a product of a category whose family shows compositions (components/pages/compositions.ts).
    expect(isCompositionCategory("kitchens")).toBe(true);
    expect(isCompositionCategory("taps")).toBe(false);
  });
});
