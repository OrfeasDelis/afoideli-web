// A technical sheet that prints its results under several columns of one page (a thickness's surfaces) and some values in
// one cell across some of them (round 17, wave 9: the owner's answer «give the 9 mm values a column per surface»).
// collected.json names the columns such a cell is printed across as a list; the record gives the page one column per
// surface, a value printed across several standing in each of them, and a value printed under one surface standing in that
// column alone. A line printed under the page's table, under no column, is taken by the columns that also take the rows of
// no column («»). Every value here is invented.
import { describe, expect, it } from "vitest";
import { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, input, NBSP, TILE_COLLECTED, TILE_SIDECAR } from "./fixtures.ts";

const page = (number: number) => ({ sourceUrl: `Journal.pdf#page=${number}` });
const ROWS = [
  { sheet: "page 1", column: "MATTE", label: "Water absorption", norm: "ISO 10545-3", value: "0,08%", ...page(11) },
  { sheet: "page 2", column: ["MATTE", "GRIP"], label: "Water absorption", norm: "ISO 10545-3", value: "0,1%", ...page(12) },
  { sheet: "page 2", column: "CANNETÉ", label: "Water absorption", norm: "ISO 10545-3", value: "0,2%", ...page(12) },
  { sheet: "page 1", column: "MATTE", label: "DCOF", norm: "ANSI A326.3", value: "≥ 0,42", ...page(11) },
  { sheet: "page 2", column: "MATTE", label: "DCOF", norm: "ANSI A326.3", value: "≥ 0,42", ...page(12) },
  { sheet: "page 2", column: "GRIP", label: "DCOF", norm: "ANSI A326.3", value: "-", ...page(12) },
  { sheet: "page 2", column: "CANNETÉ", label: "DCOF", norm: "ANSI A326.3", value: "-", ...page(12) },
  { sheet: "page 1", column: null, label: "Recommended joint", norm: null, value: "2 mm.", ...page(11) },
  { sheet: "page 2", column: null, label: "Recommended joint", norm: null, value: "3 mm.", ...page(12) },
];
const COLLECTED = edited(TILE_COLLECTED, (c) => Object.assign(c.collection, { technical: ROWS }));
const surface = (name: string, own: readonly string[] = [name, ""]) => ({ heading: `9 mm ${name}`, value: "value", rows: { sheet: ["page 2"], column: [...own] } });
const COLUMNS = [{ heading: "6 mm", value: "value", rows: { sheet: ["page 1"] } }, surface("MATTE"), surface("GRIP"), surface("CANNETÉ")];
const sidecar = (columns: readonly object[] = COLUMNS) =>
  edited(TILE_SIDECAR, (s) => {
    Object.assign(s, { technical: { source: { el: "Τεχνικό φύλλο, σελίδες 11 και 12", en: "Technical sheet, pages 11 and 12" }, columns } });
    Object.assign(s.glossary, { "Water absorption": "Απορρόφηση νερού", DCOF: "DCOF", "Recommended joint": "Συνιστώμενος αρμός" });
  });
const tile = (collected: unknown = COLLECTED, site: unknown = sidecar()) => digestCollection(input(collected, site, undefined, "scraping/BRAND-TEST/TESSERA"));
const valuesOf = (label: string, collected?: unknown, site?: unknown) => tile(collected, site).collection.technical?.rows.find((row) => row.label.en === label)?.values;

describe("a technical value printed in one cell across several columns", () => {
  it("stands in each column it is printed across, beside the values printed under one of them", () => {
    expect(valuesOf("Water absorption")).toEqual(["0,08%", "0,1%", "0,1%", "0,2%"]);
    expect(valuesOf("DCOF")).toEqual(["≥ 0,42", "≥ 0,42", "-", "-"]);
  });

  it("stands in no column it is not printed across", () => {
    const without = edited(COLLECTED, (c) => (c.collection.technical as unknown[]).splice(2, 1));

    expect(valuesOf("Water absorption", without)).toEqual(["0,08%", "0,1%", "0,1%", null]);
  });

  it("leaves a line printed under no column (none, or an empty list) to the columns that take the rows of no column", () => {
    const listed = edited(COLLECTED, (c) => Object.assign((c.collection.technical as object[])[8]!, { column: [] }));

    expect(valuesOf("Recommended joint")).toEqual([`2${NBSP}mm.`, `3${NBSP}mm.`, `3${NBSP}mm.`, `3${NBSP}mm.`]);
    expect(valuesOf("Recommended joint", listed)).toEqual(valuesOf("Recommended joint"));
  });

  it("is refused, as any row, where no column takes it", () => {
    const named = [COLUMNS[0], surface("MATTE", ["MATTE"]), surface("GRIP", ["GRIP"]), surface("CANNETÉ", ["CANNETÉ"])];

    expect(() => tile(COLLECTED, sidecar(named))).toThrow(/site\.json: technical\.columns: the row "Recommended joint" \(collection\.technical\[8\]\) is in no column/);
  });

  it("writes a record the content schema accepts", () => {
    expect(() => CollectionSchema.parse(tile().collection)).not.toThrow();
  });
});
