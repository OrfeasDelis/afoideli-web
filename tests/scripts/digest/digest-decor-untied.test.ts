// A decor row whose photograph, seen, shows another row (a page that prints one card's photograph on another card, as
// WOW Design's Raster Grid M Off White and Nouvelle Vague Old White): the sidecar unties it by the row's code, with the
// note why, and its finish shows no picture, as a row printed without one. And a decor's alt text names the surface after
// the colour only where the colour's printed name does not already hold it («Talc Matt» in Matt is not «Talc Matt Matt»).
// Every value here is invented; none is a supplier's.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, input, TILE_COLLECTED, TILE_SIDECAR } from "./fixtures.ts";

const FOLDER = "scraping/BRAND-TEST/TESSERA";
const tile = (collected: unknown, site: unknown) => digestCollection(input(collected, site, undefined, FOLDER));

const row = (name: string, code: string, image: string | null, surface = "Matte", family = "Tessera Riga") => ({ name, size: "10x30", thickness: "9 mm", surface, code, image, family, sourceUrl: "Journal.pdf#page=7" });
const picture = (file: string) => ({ file, url: null, pageUrl: null, sourceUrl: "Journal.pdf#page=7", kind: "product", caption: null, width: 600, height: 1800 });

// The page prints Riga Alba's photograph on Riga Notte's card; Riga Notte Glossy has a photograph of its own.
const COLLECTED = edited(TILE_COLLECTED, (c) => {
  Object.assign(c.collection, {
    decors: [row("Tessera Riga Alba", "TR01", "images/riga-alba.jpg"), row("Tessera Riga Notte", "TR02", "images/riga-alba.jpg"), row("Tessera Riga Notte", "TR03", "images/riga-notte-glossy.jpg", "Glossy")],
  });
  c.collection.images.push(picture("images/riga-alba.jpg"), picture("images/riga-notte-glossy.jpg"));
});
const NOTE = "The page's Riga Notte card (TR02) prints Riga Alba's photograph, riga-alba.jpg: its finish shows none.";
const sidecar = (untied: readonly unknown[] = []) =>
  edited(TILE_SIDECAR, (s) => {
    Object.assign(s, {
      decorProducts: { by: "family", types: { "Tessera Riga": { el: "Διακοσμητικό", en: "Decor" } }, imageMode: "isolated", proof: "Each card prints its own photograph.", untied },
    });
    Object.assign(s.glossary, { Glossy: "Γυαλιστερή", Matte: "Ματ" });
  });
const UNTIED = [{ code: "TR02", image: "images/riga-alba.jpg", note: NOTE }];

describe("a decor row the sidecar unties from the photograph it is printed with", () => {
  it("shows the photograph on its family's other finish only, and its own finish shows none", () => {
    const tied = tile(COLLECTED, sidecar()).products[0];
    expect(tied?.finishes.map((finish) => finish.image)).toEqual([0, 0, 1]);

    const { products, pictures } = tile(COLLECTED, sidecar(UNTIED));
    const [riga] = products;
    expect(riga?.finishes.map((finish) => [finish.note?.en, finish.image])).toEqual([
      ["TR01", 0],
      ["TR02", undefined],
      ["TR03", 1],
    ]);
    expect(riga?.gallery.map((image) => [image.src, image.alt.en])).toEqual([
      ["/media/brand-test/brand-test-tessera-tessera-riga/riga-alba.webp", "Tessera Riga Alba Matte, decor"],
      ["/media/brand-test/brand-test-tessera-tessera-riga/riga-notte-glossy.webp", "Tessera Riga Notte Glossy, decor"],
    ]);
    expect(riga?.unknown).toContain(NOTE);
    expect(pictures.map((job) => job.from)).toEqual(expect.arrayContaining(["images/riga-alba.jpg", "images/riga-notte-glossy.jpg"]));
    expect(() => ProductSchema.parse(riga)).not.toThrow();
  });

  it("writes no picture that no row of the family keeps", () => {
    const untied = [{ code: "TR03", image: "images/riga-notte-glossy.jpg", note: "The card's photograph shows another tile." }];
    const { products, pictures } = tile(COLLECTED, sidecar(untied));
    expect(products[0]?.gallery.map((image) => image.src)).toEqual(["/media/brand-test/brand-test-tessera-tessera-riga/riga-alba.webp"]);
    expect(pictures.map((job) => job.from)).not.toContain("images/riga-notte-glossy.jpg");
  });

  it.each([
    ["a code no row the record shows prints", [{ code: "TR09", image: "images/riga-alba.jpg", note: "x" }], /site\.json: decorProducts\.untied\[0\]\.code: no decor row the record shows prints the code TR09/],
    ["an image the row is not printed with", [{ code: "TR02", image: "images/riga-notte-glossy.jpg", note: "x" }], /site\.json: decorProducts\.untied\[0\]\.image: collection\.decors\[1\] \(TR02\) prints images\/riga-alba\.jpg, not images\/riga-notte-glossy\.jpg/],
    ["a code named twice", [...UNTIED, ...UNTIED], /site\.json: decorProducts\.untied: names each code once/],
  ])("refuses %s", (_, untied, message) => {
    expect(() => tile(COLLECTED, sidecar(untied))).toThrow(message);
  });

  it("refuses an image that a second row printing the code is not printed with", () => {
    const twice = edited(COLLECTED, (c) => {
      (c.collection.decors as unknown[]).push({ ...row("Tessera Riga Notte", "TR02", "images/riga-notte-glossy.jpg"), size: "20x30" });
    });
    expect(() => tile(twice, sidecar(UNTIED))).toThrow(/site\.json: decorProducts\.untied\[0\]\.image: collection\.decors\[3\] \(TR02\) prints images\/riga-notte-glossy\.jpg, not images\/riga-alba\.jpg/);
  });
});

describe("a decor's alt text", () => {
  // A family whose rows name its own variants, one of which carries a surface word, as Nouvelle's «Talc Matt».
  const VARIANTS = edited(TILE_COLLECTED, (c) => {
    Object.assign(c.collection, { decors: [row("Tessera Vague Talc Matte", "TV01", "images/vague-talc.jpg", "Matte", "Tessera Vague"), row("Tessera Vague Old White", "TV02", "images/vague-old.jpg", "Glossy", "Tessera Vague")] });
    c.collection.images.push(picture("images/vague-talc.jpg"), picture("images/vague-old.jpg"));
  });
  const SIDE = edited(TILE_SIDECAR, (s) => {
    Object.assign(s, {
      decorProducts: {
        by: "family",
        types: { "Tessera Vague": { el: "Διακοσμητικό", en: "Decor" } },
        imageMode: "isolated",
        proof: "Each card prints its own photograph.",
        variants: { "Tessera Vague": { names: ["Talc Matte", "Old White"], proof: "The cards print «Talc Matte» and «Old White»." } },
      },
    });
    Object.assign(s.glossary, { Glossy: "Γυαλιστερή", Matte: "Ματ" });
  });

  it("names the surface after the colour once: not again where the colour's printed name holds it", () => {
    const [vague] = tile(VARIANTS, SIDE).products;
    expect(vague?.gallery.map((image) => image.alt.en)).toEqual(["Tessera Vague Talc Matte, decor", "Tessera Vague Old White Glossy, decor"]);
    expect(vague?.gallery.map((image) => image.alt.el)).toEqual(["Tessera Vague Talc Matte, διακοσμητικό", "Tessera Vague Old White Glossy, διακοσμητικό"]);
  });
});
