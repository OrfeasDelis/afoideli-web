// Round 17, wave 6 (4Design's patterns): a card states the facts that tell its product from the collection's others, in
// the system's facts line. The sidecar names them by their family field (products.cardFacts); each product's card facts
// are its key facts on those fields, «label: value» in both languages. Opt-in. A field the family lacks, one no product
// states, or one every product states alike (it tells none apart) stops the digest. Every value here is invented.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input, NBSP } from "./fixtures.ts";

const COLLECTED = edited(FAMILY_COLLECTED, (c) => {
  c.products[1]!.specs.push({ label: "Flow rate", value: "4 l/min" } as never);
});
const sidecar = (cardFacts: unknown, items: object = {}) =>
  edited(FAMILY_SIDECAR, (s) => Object.assign(s.products, { cardFacts, items }));
const digest = (collected: unknown, site: unknown) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, "scraping/TAP-TEST/RIVO"));

describe("the facts a product's card states (products.cardFacts)", () => {
  it("writes none where the sidecar names none", () => {
    const { products } = digest(COLLECTED, FAMILY_SIDECAR);
    expect(products.map((product) => "cardFacts" in product)).toEqual([false, false]);
  });

  it("writes each product's key fact on the named field as «label: value», in both languages", () => {
    const { products } = digest(COLLECTED, sidecar(["flowRate"]));
    expect(products.map((product) => product.cardFacts)).toEqual([
      [{ el: `Παροχή: 5${NBSP}l/min`, en: `Flow rate: 5${NBSP}l/min` }],
      [{ el: `Παροχή: 4${NBSP}l/min`, en: `Flow rate: 4${NBSP}l/min` }],
    ]);
    expect(products.map((product) => product.keyFacts.find((fact) => fact.label.en === "Flow rate")?.value)).toEqual([`5${NBSP}l/min`, `4${NBSP}l/min`]);
    for (const product of products) expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it("writes none for a product whose sidecar leaves the field's label out", () => {
    const third = edited(COLLECTED, (c) => {
      c.products.push({
        name: "Rivo tall mixer",
        code: "RV 200",
        pageUrl: "https://www.example.org/rivo/rv200",
        type: "Basin mixer",
        description: null,
        specs: [{ label: "Flow rate", value: "6 l/min" }],
        finishes: [],
        images: [],
        documents: [],
      } as never);
    });
    const { products } = digest(third, sidecar(["flowRate"], { "RV 100": { leaveOut: ["Flow rate"], unknown: ["Its flow rate is in doubt."] } }));
    expect(products.map((product) => product.cardFacts?.length ?? 0)).toEqual([0, 1, 1]);
  });

  it.each([
    ["a field the family does not have", ["finish"], /site\.json: products\.cardFacts\[0\]: "finish" is not a field of taps \(mounting, flowRate, dimensions\)/],
    ["a field no product states", ["mounting"], /site\.json: products\.cardFacts\[0\]: no product states "mounting"/],
  ])("refuses %s", (_, cardFacts, message) => {
    expect(() => digest(COLLECTED, sidecar(cardFacts))).toThrow(message);
  });

  it("refuses a field every product states alike, which tells none apart", () => {
    const alike = edited(COLLECTED, (c) => Object.assign(c.products[1]!.specs[0]!, { value: "5 l/min" }));
    expect(() => digest(alike, sidecar(["flowRate"]))).toThrow(/site\.json: products\.cardFacts\[0\]: every product states "flowRate" alike, so it tells none apart/);
  });

  it("refuses a field named twice", () => {
    expect(() => digest(COLLECTED, sidecar(["flowRate", "flowRate"]))).toThrow(/site\.json: products\.cardFacts: names each field once/);
  });
});
