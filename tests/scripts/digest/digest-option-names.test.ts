// A finish's descriptive name in Greek on Greek pages, its colour names as printed (round 17, wave 8: the owner's answer
// to CN-13, «Descriptive words in Greek, colour names as printed, as on Itaca»). The sidecar gives the Greek of each
// printed finish name that describes the finish (optionNames, opt-in); the collection's options and its products'
// finishes then read in Greek on the Greek page and as printed on the English one, and the record says so in unknown.
// A name the sidecar does not list (a colour's name) stays one printed string. Every value here is invented.
import { describe, expect, it } from "vitest";
import { CollectionSchema, ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const COLLECTED = edited(FAMILY_COLLECTED, (c) => {
  Object.assign(c.products[0]!, { finishes: [{ name: "Chrome", code: "RV 100 CR" }, { name: "Matt Black", code: "RV 100 NO" }] });
});
const sidecar = (names: Readonly<Record<string, string>> | undefined) => edited(FAMILY_SIDECAR, (s) => Object.assign(s, names === undefined ? {} : { optionNames: names }));
const digest = (names: Readonly<Record<string, string>> | undefined) => digestCollection(input(COLLECTED, sidecar(names), FAMILY_BRAND_SIDECAR, FOLDER));

const NOTE = "On the Greek page the printed finish name «Matt Black» reads «Μαύρο ματ» (data/site.json, optionNames); colour names stay as printed, and the English page shows every name as printed.";

describe("descriptive finish names in Greek", () => {
  it("names the collection's option and the product's finish in both languages, and leaves a name it does not list as printed", () => {
    const result = digest({ "Matt Black": "Μαύρο ματ" });
    expect(result.collection.colours.map((option) => option.name)).toEqual(["Chrome", { el: "Μαύρο ματ", en: "Matt Black" }]);
    expect(result.products[0]?.finishes.map((finish) => finish.name)).toEqual(["Chrome", { el: "Μαύρο ματ", en: "Matt Black" }]);
    expect(result.collection.colours.map((option) => option.id)).toEqual(["chrome", "matt-black"]);
    expect(() => CollectionSchema.parse(result.collection)).not.toThrow();
    expect(() => ProductSchema.parse(result.products[0])).not.toThrow();
  });

  it("says in the collection's unknown and in the unknown of each product that shows such a name which names read in Greek", () => {
    const result = digest({ "Matt Black": "Μαύρο ματ" });
    expect(result.collection.unknown).toContain(NOTE);
    expect(result.products[0]?.unknown).toContain(NOTE);
    expect(result.products[1]?.unknown ?? []).not.toContain(NOTE);
  });

  it("changes nothing for a sidecar that gives no optionNames", () => {
    const result = digest(undefined);
    expect(result.collection.colours.map((option) => option.name)).toEqual(["Chrome", "Matt Black"]);
    expect(result.collection.unknown ?? []).not.toContain(NOTE);
  });

  it("refuses a name no option or finish of collected.json prints", () => {
    expect(() => digest({ "Gloss White": "Λευκό γυαλιστερό" })).toThrow(/site\.json: optionNames\["Gloss White"\]: no option or finish of collected\.json is named so/u);
  });
});
