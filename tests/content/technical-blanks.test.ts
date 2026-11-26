// A technical cell the source prints blank is not an unknown one: the record keeps it blank ("") and the page shows
// nothing there, while a cell no one has read stays null, unknown, and reads [PLACEHOLDER] in review. DIN's catalogue
// (page 88) prints the «Value required» cells of DCOF, BS 7976-2 and the declarations empty; Glam Luxe's 6 mm staining
// class, printed per surface, is not yet read from the sheet, so it stays unknown (its 9 mm frost resistance is read).
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { PLACEHOLDER } from "@/lib/content/constants";
import { readFileSync } from "node:fs";

const record = (slug: string) => JSON.parse(readFileSync(`content/collections/${slug}.json`, "utf8")) as { technical: { rows: { label: { en: string }; values: unknown[] }[] } };
const valuesOf = (slug: string, label: string) => record(slug).technical.rows.find((row) => row.label.en === label)?.values;

describe("a printed blank and an unknown cell", () => {
  it("stores DIN's printed blanks as blank, and shows nothing in them on either page", async () => {
    for (const label of ["DCOF", "BS 7976-2", "VOC Emission", "HPD"]) expect(valuesOf("mutina-din", label)?.[0], label).toBe("");
    for (const locale of ["el", "en"] as const) {
      const row = (await getCollection(locale, "mutina-din"))?.technical?.rows.find((item) => item.norm === "DCOF" || item.label === "DCOF");
      expect(row?.values[0]).toBe("");
    }
  });

  it("keeps Glam Luxe's unread cell unknown: the 6 mm staining class, printed per surface (the 9 mm frost cell is read, CN-02)", async () => {
    expect(valuesOf("florim-glam-luxe", "Frost resistance")).toEqual([{ el: "Ανθεκτικό", en: "Resistant" }, { el: "Ανθεκτικό", en: "Resistant" }]);
    expect(valuesOf("florim-glam-luxe", "Resistance to staining")?.[0]).toBeNull();
    const view = await getCollection("en", "florim-glam-luxe");
    expect(view?.technical?.rows.find((row) => row.label === "Resistance to staining")?.values[0]).toBe(PLACEHOLDER);
  });
});
