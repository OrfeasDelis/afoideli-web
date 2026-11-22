// Round 17, wave 6 (Impregnati's head): a record whose sizes tab lists its named formats may leave the sizes key fact out
// (sizeFact: false), and a record whose rows print one thickness in forms that differ only by the format legend's marks
// («mm. 15 (nobile 4 mm.)*» beside «mm. 15 (nobile 4 mm.)») states it once, in the printed form the sidecar names; each
// row keeps its own, and the note on the sources goes to unknown. Both are opt-in. Every value here is invented.
import { describe, expect, it } from "vitest";
import { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, input, MINIMAL_COLLECTED, MINIMAL_SIDECAR, NBSP } from "./fixtures.ts";

const ROW = { realSize: null, surfaces: [], colours: [], codes: {}, sourceUrl: "Journal.pdf#page=4" };
const MARKED = edited(MINIMAL_COLLECTED, (c) => {
  c.collection.sizes.push(
    { ...ROW, name: "LISTELLO 90", size: "90x1.900 mm**", thickness: "mm. 15 (nobile 4 mm.)*" } as never,
    { ...ROW, name: "SPINA 90", size: "90x620 mm", thickness: "mm. 15 (nobile 4 mm.)" } as never,
  );
  Object.assign(c.collection, { formatNotes: { en: ["* Nominal top layer, test note", "** Cut in two, test note"] } });
});
const LEGEND = [
  { badge: "**", meaning: { el: "Κομμένο στα δύο, σημείωση δοκιμής", en: "Cut in two, test note" } },
  { badge: "*", meaning: { el: "Ονομαστική στρώση, σημείωση δοκιμής", en: "Nominal top layer, test note" } },
];
const NOTE = "The page prints the asterisk on the planks only; the sheet prints it on every format.";
const site = (extra: object) =>
  edited(MINIMAL_SIDECAR, (s) => Object.assign(s, { formatLegend: LEGEND, leftOut: { "collection.formatNotes": "Shown as the format legend." } }, extra));
const rows = (collection: ReturnType<typeof digestCollection>["collection"]) => Object.values(collection.formats).flat();

describe("the sizes key fact, left out where the sizes tab lists the named formats (sizeFact: false)", () => {
  it("states the sizes as a key fact by default", () => {
    const { collection } = digestCollection(input(MARKED, site({})));
    expect(collection.keyFacts.map((fact) => fact.label.en)).toEqual(["Sizes"]);
  });

  it("states none with sizeFact false, and keeps every size row", () => {
    const { collection } = digestCollection(input(MARKED, site({ sizeFact: false })));
    expect(collection.keyFacts).toEqual([]);
    expect(rows(collection).map((row) => row.format)).toEqual([`LISTELLO 90: 90x1.900${NBSP}mm**`, `SPINA 90: 90x620${NBSP}mm`]);
  });

  it("refuses sizeFact false for a record that prints no size", () => {
    expect(() => digestCollection(input(MINIMAL_COLLECTED, edited(MINIMAL_SIDECAR, (s) => Object.assign(s, { sizeFact: false }))))).toThrow(
      /site\.json: sizeFact: collected\.json prints no size row; leave sizeFact out/,
    );
  });
});

describe("one thickness stated once, where the rows print it with and without a legend mark (thickness)", () => {
  it("states both printed forms without it", () => {
    expect(digestCollection(input(MARKED, site({}))).collection.thickness).toEqual([`mm. 15 (nobile 4${NBSP}mm.)*`, `mm. 15 (nobile 4${NBSP}mm.)`]);
  });

  it("states the named form once, keeps each row's own, and puts the note in unknown", () => {
    const { collection } = digestCollection(input(MARKED, site({ thickness: { use: "mm. 15 (nobile 4 mm.)*", note: NOTE } })));
    expect(collection.thickness).toEqual([`mm. 15 (nobile 4${NBSP}mm.)*`]);
    expect(rows(collection).map((row) => row.thickness)).toEqual([`mm. 15 (nobile 4${NBSP}mm.)*`, `mm. 15 (nobile 4${NBSP}mm.)`]);
    expect(collection.formatLegend.map((entry) => entry.badge)).toEqual(["**", "*"]);
    expect(collection.unknown).toContain(NOTE);
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
  });

  it.each([
    ["a form no row prints", { use: "mm. 14 (nobile 4 mm.)*", note: NOTE }, /site\.json: thickness\.use: "mm\. 14 \(nobile 4 mm\.\)\*" is printed by no size row/],
    ["forms that differ by more than the legend's marks", { use: "mm. 15 (nobile 4 mm.)*", note: NOTE }, /site\.json: thickness\.use: "mm\. 15 \(nobile 4 mm\.\)\*" and "mm\. 14 \(nobile 4 mm\.\)" differ by more than the format legend's marks/],
  ])("refuses %s", (what, thickness, message) => {
    const collected = what.startsWith("forms") ? edited(MARKED, (c) => Object.assign(c.collection.sizes[1]!, { thickness: "mm. 14 (nobile 4 mm.)" })) : MARKED;
    expect(() => digestCollection(input(collected, site({ thickness })))).toThrow(message);
  });

  it("refuses it where every row prints the thickness one way already", () => {
    const same = edited(MARKED, (c) => Object.assign(c.collection.sizes[1]!, { thickness: "mm. 15 (nobile 4 mm.)*" }));
    expect(() => digestCollection(input(same, site({ thickness: { use: "mm. 15 (nobile 4 mm.)*", note: NOTE } })))).toThrow(
      /site\.json: thickness: every size row prints the thickness one way; leave thickness out/,
    );
  });
});
