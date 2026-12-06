// Decors printed with codes whose rows name no colour of the collection but one of their family's own variants, as a
// decor printed in two colourways, each in two surfaces («… Deco 01 60120», «… Deco 01 60120 Kry», «… Deco 02 60120»):
// the sidecar lists each such family's variants with the proof of their names, and each row's finish is named by the
// variant its name prints. Every value here is invented; none is a supplier's.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, input, TILE_COLLECTED, TILE_SIDECAR } from "./fixtures.ts";

const FOLDER = "scraping/BRAND-TEST/TESSERA";
const tile = (collected: unknown, site: unknown) => digestCollection(input(collected, site, undefined, FOLDER));

const ROWS = [
  { name: "Tessera Motivo 01 60x120", size: "60x120", thickness: "9 mm", surface: "Matte", code: "TM01", image: "images/m-01-matte.jpg", family: "Tessera Motivo", sourceUrl: "Journal.pdf#page=7" },
  { name: "Tessera Motivo 01 60x120 Lux", size: "60x120", thickness: "9 mm", surface: "Glossy", code: "TM02", image: null, family: "Tessera Motivo", sourceUrl: "Journal.pdf#page=7" },
  { name: "Tessera Motivo 02 60x120", size: "60x120", thickness: "9 mm", surface: "Matte", code: "TM03", image: null, family: "Tessera Motivo", sourceUrl: "Journal.pdf#page=7" },
  { name: "Tessera Motivo 02 60x120 Lux", size: "60x120", thickness: "9 mm", surface: "Glossy", code: "TM04", image: null, family: "Tessera Motivo", sourceUrl: "Journal.pdf#page=7" },
];
const PROOF = "The journal's decor table prints «Motivo 01» and «Motivo 02», each one code across the colour rows it combines (page 7).";

const COLLECTED = edited(TILE_COLLECTED, (c) => {
  Object.assign(c.collection, { decors: ROWS });
  c.collection.images.push({ file: "images/m-01-matte.jpg", url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=7", kind: "product", caption: null, width: 800, height: 1600 });
});
const SIDECAR = edited(TILE_SIDECAR, (s) => {
  Object.assign(s, {
    decorProducts: {
      by: "family",
      types: { "Tessera Motivo": { el: "Διακοσμητικό", en: "Decor" } },
      imageMode: "isolated",
      proof: "The decor table prints each row with its own photograph.",
      variants: { "Tessera Motivo": { names: ["Motivo 01", "Motivo 02"], proof: PROOF } },
    },
  });
  Object.assign(s.glossary, { Glossy: "Γυαλιστερή", Matte: "Ματ" });
});

const variants = (change: (entry: { names: string[]; proof: string }) => void) =>
  edited(SIDECAR, (s) => change((s as unknown as { decorProducts: { variants: Record<string, { names: string[]; proof: string }> } }).decorProducts.variants["Tessera Motivo"]!));

/** One matte row of the family per printed name, coded in order. */
const rowsNamed = (names: readonly string[]) =>
  names.map((name, at) => ({ name, size: "60x120", thickness: "9 mm", surface: "Matte", code: `TV${at + 1}`, image: null, family: "Tessera Motivo", sourceUrl: "Journal.pdf#page=7" }));
const withRows = (rows: readonly unknown[]) => edited(TILE_COLLECTED, (c) => Object.assign(c.collection, { decors: rows }));
const naming = (names: string[], change: (s: Record<string, unknown>) => void = () => undefined) =>
  edited(
    variants((entry) => {
      entry.names = names;
    }),
    (s) => change(s as unknown as Record<string, unknown>),
  );

describe("decor rows that name their family's variants, not the collection's colours", () => {
  it("become one product whose finishes are named by the variants, grouped by surface, each coded in the one size row", () => {
    const [motivo] = tile(COLLECTED, SIDECAR).products;

    expect(motivo).toMatchObject({
      name: "Tessera Motivo",
      type: { el: "Διακοσμητικό", en: "Decor" },
      finishes: [
        { id: "motivo-01-matte", name: "Motivo 01", swatch: null, status: "documented", note: { el: "TM01", en: "TM01" }, group: { el: "Ματ", en: "Matte" }, image: 0 },
        { id: "motivo-01-glossy", name: "Motivo 01", swatch: null, status: "documented", note: { el: "TM02", en: "TM02" }, group: { el: "Γυαλιστερή", en: "Glossy" } },
        { id: "motivo-02-matte", name: "Motivo 02", swatch: null, status: "documented", note: { el: "TM03", en: "TM03" }, group: { el: "Ματ", en: "Matte" } },
        { id: "motivo-02-glossy", name: "Motivo 02", swatch: null, status: "documented", note: { el: "TM04", en: "TM04" }, group: { el: "Γυαλιστερή", en: "Glossy" } },
      ],
      formats: [{ format: "60x120", thickness: 9, codes: { "motivo-01-matte": "TM01", "motivo-01-glossy": "TM02", "motivo-02-matte": "TM03", "motivo-02-glossy": "TM04" } }],
    });
    expect(() => ProductSchema.parse(motivo)).not.toThrow();
  });

  it("say in the product's unknown how the finishes are named, with the proof", () => {
    const [motivo] = tile(COLLECTED, SIDECAR).products;

    expect(motivo?.unknown).toContain(`Where a row names no colour of the collection, its finish is named by the variant it prints («Motivo 01», «Motivo 02»). ${PROOF}`);
  });

  it("say the same where other rows of the family name a colour of the collection, which keep its name", () => {
    const [motivo] = tile(withRows(rowsNamed(["Tessera Motivo Alba 60x120", "Tessera Motivo 01 60x120"])), naming(["01"])).products;

    expect(motivo?.finishes.map((finish) => finish.name)).toEqual(["Alba", "01"]);
    expect(motivo?.unknown).toContain(`Where a row names no colour of the collection, its finish is named by the variant it prints («01»). ${PROOF}`);
    expect(motivo?.unknown?.some((sentence) => sentence.startsWith("Its rows name no colour"))).toBe(false);
  });

  it("leave a family the sidecar gives no variants as it was: a row that names no colour is refused", () => {
    const without = edited(SIDECAR, (s) => delete (s as unknown as { decorProducts: { variants?: unknown } }).decorProducts.variants);

    expect(() => tile(COLLECTED, without)).toThrow(/collected\.json: collection\.decors\[0\]\.name: "Tessera Motivo 01 60x120" names no colour of the collection/);
  });

  it.each([
    ["a variant no row of the family prints", variants((entry) => entry.names.push("Motivo 03")), /site\.json: decorProducts\.variants\["Tessera Motivo"\]\.names: "Motivo 03" is printed in no row of the family/],
    [
      "a family no decor row prints",
      edited(SIDECAR, (s) => Object.assign((s as unknown as { decorProducts: { variants: object } }).decorProducts.variants, { Plinth: { names: ["Plinth 01"], proof: PROOF } })),
      /site\.json: decorProducts\.variants\["Plinth"\]: no decor row prints this family/,
    ],
    ["a variant named twice", variants((entry) => entry.names.push("Motivo 01")), /site\.json: decorProducts\.variants\.Tessera Motivo\.names: names each variant once/],
  ])("refuse %s", (_, site, message) => {
    expect(() => tile(COLLECTED, site)).toThrow(message);
  });
});

describe("a variant is read in its rows' names as whole words", () => {
  it("so a variant printed as figures stands apart from the figures of the size beside it («01» beside «60120»)", () => {
    const [motivo] = tile(withRows(rowsNamed(["Tessera Motivo 01 60120", "Tessera Motivo 02 60120"])), naming(["01", "02"])).products;

    expect(motivo?.finishes).toEqual([
      { id: "01", name: "01", swatch: null, status: "documented", note: { el: "TV1", en: "TV1" } },
      { id: "02", name: "02", swatch: null, status: "documented", note: { el: "TV2", en: "TV2" } },
    ]);
    expect(motivo?.formats[0]?.codes).toEqual({ "01": "TV1", "02": "TV2" });
  });

  it("so a row whose variant the sidecar does not list is refused, though a listed one is part of its name («Motivo 1» in «Motivo 12»)", () => {
    const rows = withRows(rowsNamed(["Tessera Motivo 1 60x120", "Tessera Motivo 12 60x120"]));

    expect(() => tile(rows, naming(["Motivo 1"]))).toThrow(/collected\.json: collection\.decors\[1\]\.name: "Tessera Motivo 12 60x120" names no colour of the collection/);
  });

  it("refuse two rows that land on one finish of the product, so that no code takes another's place", () => {
    const rows = withRows([...rowsNamed(["Tessera Motivo 01 60x120"]), { ...rowsNamed(["Tessera Motivo 01 30x60"])[0], size: "30x60", code: "TV9" }]);

    expect(() => tile(rows, naming(["01"]))).toThrow(
      /collected\.json: collection\.decors\[1\]\.name: "Tessera Motivo 01 30x60" lands on the finish "01" of "Tessera Motivo", as collection\.decors\[0\] \("Tessera Motivo 01 60x120"\) does/,
    );
  });

  it.each([
    [
      "a variant printed only in a row the record withholds",
      naming(["01", "02"], (s) => Object.assign(s, { withheld: [{ code: "TV2", note: "The journal and the sheet print two codes." }] })),
      /site\.json: decorProducts\.variants\["Tessera Motivo"\]\.names: "02" is printed in no row of the family the record shows \(Tessera Motivo 01 60x120\)/,
    ],
    [
      "a family whose every row the record withholds",
      naming(["01", "02"], (s) =>
        Object.assign(s, {
          withheld: [
            { code: "TV1", note: "The journal and the sheet print two codes." },
            { code: "TV2", note: "The journal and the sheet print two codes." },
          ],
        }),
      ),
      /site\.json: decorProducts\.variants\["Tessera Motivo"\]: every row of this family is withheld/,
    ],
  ])("refuse %s", (_, site, message) => {
    expect(() => tile(withRows(rowsNamed(["Tessera Motivo 01 60x120", "Tessera Motivo 02 60x120"])), site)).toThrow(message);
  });
});
