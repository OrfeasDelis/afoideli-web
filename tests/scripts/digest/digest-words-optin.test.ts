// The owner's rule for printed words (Greek for the words; figures, units, codes and names as printed) where a sidecar
// opts in beyond technical tables and sizes (round 17, wave 8, his answer «Yes, the same rule» for 4Design's size lines
// and mill spacing): a product spec label and a key fact the sidecar states as printed, each marked `words: true`, take
// the site's one word list's Greek (words.ts) on the Greek page; the English page shows the print, and the record says
// which words in unknown. Without the mark nothing changes.
// Every value here is invented.
import { describe, expect, it } from "vitest";
import { CollectionSchema, ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input, MINIMAL_COLLECTED, MINIMAL_SIDECAR, NBSP } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const SPACING = "10 mm (5 vuoto + 5 pieno) / (5 empty + 5 full)";
const SPACING_EL = `10${NBSP}mm (5 κενό + 5 πλήρες) / (5 κενό + 5 πλήρες)`;

describe("a product spec label marked words: true", () => {
  const collected = edited(FAMILY_COLLECTED, (c) => Object.assign(c.products[0]!, { specs: [{ label: "Flow rate", value: "5 l/min" }, { label: "Dimensions", value: SPACING }] }));
  const sidecar = (words: boolean) =>
    edited(FAMILY_SIDECAR, (s) => Object.assign(s, { products: { ...s.products, specs: { "Flow rate": { key: "flowRate" }, Dimensions: { key: "dimensions", ...(words ? { words: true } : {}) } } } }));
  const digest = (words: boolean) => digestCollection(input(collected, sidecar(words), FAMILY_BRAND_SIDECAR, FOLDER));

  it("gives its values the word list's Greek on the Greek page and the print on the English one", () => {
    const product = digest(true).products[0];
    expect(product?.keyFacts.find((fact) => fact.label.en === "Dimensions")?.value).toEqual({ el: SPACING_EL, en: `10${NBSP}mm (5 vuoto + 5 pieno) / (5 empty + 5 full)` });
    expect(product?.keyFacts.find((fact) => fact.label.en === "Flow rate")?.value).toBe(`5${NBSP}l/min`);
    expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it("names the words in the product's unknown", () => {
    expect(digest(true).products[0]?.unknown).toContain(
      "The source prints no Greek: on the Greek page its facts give the printed words «vuoto», «empty» as «κενό» and «pieno», «full» as «πλήρες», through the site's word list (scripts/lib/digest/words.ts); figures, units, codes and names stay as printed, and the English page shows them as printed. The Greek awaits the owner's review.",
    );
  });

  it("keeps the print in both languages without the mark", () => {
    const product = digest(false).products[0];
    expect(product?.keyFacts.find((fact) => fact.label.en === "Dimensions")?.value).toBe(`10${NBSP}mm (5 vuoto + 5 pieno) / (5 empty + 5 full)`);
    expect(product?.unknown?.some((line) => line.includes("its facts give the printed words"))).toBe(false);
  });
});

describe("a key fact the sidecar states as printed, marked words: true", () => {
  const SIZES = "RIGID PANELS 3000 (GRAIN DIRECTION) × 1200 MM · SHEETS 3130 (GRAIN DIRECTION) × 600 MM";
  // The page prints the sizes the key fact states, as 4Design's line pages do.
  const collected = edited(MINIMAL_COLLECTED, (c) => Object.assign(c.collection, { features: [{ text: SIZES, sourceUrl: "https://www.example.com/one" }] }));
  const sidecar = (words: boolean) => edited(MINIMAL_SIDECAR, (s) => Object.assign(s, { keyFacts: [{ label: { el: "Μεγέθη", en: "Sizes" }, value: SIZES, ...(words ? { words: true } : {}) }] }));

  it("states it with the word list's Greek on the Greek page, the print on the English one, and says so in unknown", () => {
    const { collection } = digestCollection(input(collected, sidecar(true)));
    expect(collection.keyFacts.at(-1)).toEqual({
      label: { el: "Μεγέθη", en: "Sizes" },
      value: { el: `Άκαμπτα πάνελ 3000 (κατεύθυνση νερών) × 1200${NBSP}MM · Φύλλα 3130 (κατεύθυνση νερών) × 600${NBSP}MM`, en: SIZES.replace(/ MM/g, `${NBSP}MM`) },
    });
    expect(collection.unknown?.some((line) => line.startsWith("The source prints no Greek: on the Greek page the key facts give the printed words «RIGID PANELS» as «Άκαμπτα πάνελ»"))).toBe(true);
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
  });

  it("keeps the print in both languages without the mark", () => {
    const { collection } = digestCollection(input(collected, sidecar(false)));
    expect(collection.keyFacts.at(-1)?.value).toBe(SIZES.replace(/ MM/g, `${NBSP}MM`));
  });

  it("refuses the mark on a key fact the sidecar writes in both languages", () => {
    const both = edited(MINIMAL_SIDECAR, (s) => Object.assign(s, { keyFacts: [{ label: { el: "Μεγέθη", en: "Sizes" }, value: { el: "Α", en: "A" }, words: true }] }));
    expect(() => digestCollection(input(collected, both))).toThrow(/site\.json: keyFacts\[0\]\.words: only a value written as printed, one string, takes the word list's Greek/);
  });
});
