// What a sanitary ware product is, from its type line (components/pages/sanitary-kinds.ts): a washbasin, a WC, a bidet,
// a bath or other, read in Greek and in English alike, so that a product joins the same group and the same sub-category
// on both pages.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sanitaryKindOf, sanitarySubOf } from "@/components/pages/sanitary-kinds";

const PRODUCTS = join(import.meta.dirname, "..", "..", "content", "products");

interface Record {
  readonly slug: string;
  readonly category?: string | null;
  readonly type: { readonly el: string; readonly en: string };
}

const sanitary = (): readonly Record[] =>
  readdirSync(PRODUCTS)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(PRODUCTS, file), "utf8")) as Record)
    .filter((record) => record.category === "sanitary");

describe("sanitaryKindOf", () => {
  it.each([
    ["Επικαθήμενος νιπτήρας", "washbasin"],
    ["semi-recessed and undercounter washbasins", "washbasin"],
    ["countertop – wall hung basin", "washbasin"],
    ["Επιδαπέδια μονάδα 40 για τοποθέτηση νιπτήρα", "washbasin"],
    ["Κρεμαστή λεκάνη, rimless", "wc"],
    ["KIT monoblock wc goclean", "wc"],
    ["Λεκάνες και μπιντέ δαπέδου", "wc"],
    ["floor mounted wc & bidet", "wc"],
    ["ΚΡΕΜΑΣΤΟ ΜΠΙΝΤΕ", "bidet"],
    ["Wall-hung bidet", "bidet"],
    ["Ελεύθερη μπανιέρα", "bath"],
    ["Freestanding bathtub", "bath"],
    ["Bathroom cabinet", "other"],
    ["soft-close cover for urinal", "other"],
  ])("reads «%s» as %s", (type, kind) => {
    expect(sanitaryKindOf(type)).toBe(kind);
  });

  it("files a washbasin under Νιπτήρες, a WC and a bidet under Λεκάνες – Μπιντέ, a bath under Μπανιέρες, and other things under none", () => {
    expect(sanitarySubOf("Νιπτήρας με κολώνα")).toBe("washbasins");
    expect(sanitarySubOf("Floor-standing WC, rimless")).toBe("wc");
    expect(sanitarySubOf("Επιδαπέδιο μπιντέ")).toBe("wc");
    expect(sanitarySubOf("Freestanding bathtub")).toBe("baths");
    expect(sanitarySubOf("soft-close cover for urinal")).toBeNull();
  });

  it("reads every sanitary ware record alike in Greek and in English", () => {
    const records = sanitary();
    expect(records.length).toBeGreaterThan(30);
    const differ = records.filter((record) => sanitaryKindOf(record.type.el) !== sanitaryKindOf(record.type.en)).map((record) => record.slug);
    expect(differ).toEqual([]);
  });
});
