// Mutina Emisferi's record after the owner's answers (round 17, wave 6): the required values Mutina's sheet prints empty
// are blank, not unknown (page 10, seen rendered), so the table reads no «[PLACEHOLDER]»; the complementary pieces stand
// beside the adhesive among the collection's key facts; the size row's Greek note is Greek; and no fact line repeats the
// colour band.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { PLACEHOLDER } from "@/lib/content/constants";

const SLUG = "mutina-emisferi";
const record = JSON.parse(readFileSync(`content/collections/${SLUG}.json`, "utf8")) as {
  readonly facts: readonly unknown[];
  readonly formats: Readonly<Record<string, readonly { readonly note?: { readonly el: string; readonly en: string } }[]>>;
};
const BLANK = ["LEED CERTIFICATION 4.1", "VOC Emission", "Declaration of Contents", "SDS", "BPD3", "HPD"];

describe("Emisferi's record", () => {
  it.each(["el", "en"] as const)("prints its blank required values blank and no [PLACEHOLDER] in its table (%s)", async (locale) => {
    const view = await getCollection(locale, SLUG);
    const rows = view?.technical?.rows ?? [];
    const english = (await getCollection("en", SLUG))?.technical?.rows ?? [];

    for (const label of BLANK) {
      const at = english.findIndex((row) => row.label === label);
      expect(rows[at]?.values[0], label).toBe("");
    }
    expect(rows.flatMap((row) => [row.norm, ...row.values]).filter((cell) => cell.includes(PLACEHOLDER))).toEqual([]);
  });

  it("states the complementary pieces beside the adhesive, as the sheet prints them", async () => {
    expect((await getCollection("el", SLUG))?.keyFacts.slice(-2)).toEqual([
      { label: "Κόλλα", value: "Mutina adhesive, οργανική κόλλα χωρίς διαλύτες, πωλείται χωριστά" },
      { label: "Συμπληρωματικά τεμάχια", value: "Linear profile 300, Top profile 300" },
    ]);
    expect((await getCollection("en", SLUG))?.keyFacts.at(-1)).toEqual({ label: "Complementary pieces", value: "Linear profile 300, Top profile 300" });
  });

  it("gives its size row's note in Greek, the figures as printed, each joined to its unit by a non-breaking space (CN-20)", () => {
    expect(record.formats._?.[0]?.note).toEqual({
      el: "Πραγματικό μέγεθος 33x33x10\u00A0cm με ανοχή 5\u00A0mm (χειροποίητο προϊόν)",
      en: "Real size 33x33x10\u00A0cm with a tolerance of 5\u00A0mm (artisanal product)",
    });
  });

  it("has no fact line that repeats the colour band", async () => {
    expect(record.facts).toEqual([]);
    expect((await getCollection("el", SLUG))?.facts.some((fact) => fact.includes("Beige"))).toBe(false);
  });
});
