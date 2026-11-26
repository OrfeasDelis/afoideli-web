// The digest step (scripts/lib/digest): a collection folder's collected.json and its two sidecars become a site record
// that the content schemas accept, with every printed value carried as printed and nothing added. Pure: no file is read.
import { describe, expect, it } from "vitest";
import { BrandSchema, CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { parseCollected, parseSiteSidecar } from "../../../scripts/lib/digest/schemas.ts";
import { BRAND_SIDECAR, edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input, MINIMAL_COLLECTED, MINIMAL_SIDECAR, NBSP, TILE_COLLECTED, TILE_SIDECAR } from "./fixtures.ts";

const tile = () => digestCollection(input(TILE_COLLECTED, TILE_SIDECAR));

describe("a tile collection: colours × surfaces × codes", () => {
  it("writes a record the content schema accepts, in review, with its slug, category and sub", () => {
    const { collection } = tile();

    expect(() => CollectionSchema.parse(collection)).not.toThrow();
    expect(collection).toMatchObject({ id: "brand-test-tessera", slug: "brand-test-tessera", status: "review", name: "Tessera", brand: "brand-test", category: "tiles", sub: "bricklane" });
  });

  it("names the colours as printed, each with the image the sidecar proves, else none", () => {
    expect(tile().collection.colours).toEqual([
      { id: "alba", name: "Alba", swatch: "/media/brand-test/tessera/t-p4-1.webp", status: "documented" },
      { id: "notte", name: "Notte", swatch: null, status: "documented" },
    ]);
  });

  it("gives each surface the sidecar's id, label and description and the thicknesses its rows print", () => {
    expect(tile().collection.surfaces).toEqual([
      { id: "natural", name: "Natural finish", desc: { el: "Απαλή", en: "Soft" }, thickness: [8] },
      { id: "rigata", name: "RIGATA", desc: { el: "Ραβδωτή", en: "Ribbed" }, thickness: [8] },
    ]);
  });

  it("writes one size row per surface with the printed size, thickness and the code of each colour in that surface", () => {
    const { formats } = tile().collection;

    expect(formats).toEqual({
      natural: [{ format: `5x30${NBSP}cm - 2”x12”`, thickness: 8, codes: { alba: "TS01", notte: "TS02" } }],
      rigata: [{ format: `5x30${NBSP}cm - 2”x12”`, thickness: 8, codes: { alba: "TS03", notte: "TS04" } }],
    });
  });

  it("notes a row's printed real size, in the sidecar glossary's Greek when the glossary gives it whole, else as printed (round 17, wave 6)", () => {
    const REAL = "5x30 cm with a tolerance of 1 mm (test piece)";
    // A figure and its unit stay on one line on the page: the record joins them with a non-breaking space.
    const SET_REAL = `5x30${NBSP}cm with a tolerance of 1${NBSP}mm (test piece)`;
    const collected = edited(TILE_COLLECTED, (c) => Object.assign(c.collection.sizes[0]!, { realSize: REAL }));
    const note = (site: unknown) => digestCollection(input(collected, site)).collection.formats.natural?.[0]?.note;

    expect(note(TILE_SIDECAR)).toEqual({ el: `Πραγματικό μέγεθος ${SET_REAL}`, en: `Real size ${SET_REAL}` });
    expect(note(edited(TILE_SIDECAR, (s) => Object.assign(s.glossary, { [REAL]: "5x30 cm με ανοχή 1 mm (δοκιμαστικό τεμάχιο)" })))).toEqual({
      el: `Πραγματικό μέγεθος 5x30${NBSP}cm με ανοχή 1${NBSP}mm (δοκιμαστικό τεμάχιο)`,
      en: `Real size ${SET_REAL}`,
    });
  });

  it("withholds a disputed code: its cell is left out, a row left with none is dropped, and the reason is in unknown", () => {
    const withheld = (codes: readonly string[]) => ({ ...TILE_SIDECAR, withheld: codes.map((code) => ({ code, note: `${code}: the two sources print it under different colours.` })) });
    const one = digestCollection(input(TILE_COLLECTED, withheld(["TS03"]))).collection;
    const both = digestCollection(input(TILE_COLLECTED, withheld(["TS03", "TS04"]))).collection;

    expect(one.formats.rigata).toEqual([{ format: `5x30${NBSP}cm - 2”x12”`, thickness: 8, codes: { notte: "TS04" } }]);
    expect(one.unknown).toContain("TS03: the two sources print it under different colours.");
    expect(both.formats).toEqual({ natural: [{ format: `5x30${NBSP}cm - 2”x12”`, thickness: 8, codes: { alba: "TS01", notte: "TS02" } }] });
    expect(() => CollectionSchema.parse(both)).not.toThrow();
    expect(() => digestCollection(input(TILE_COLLECTED, withheld(["TS99"])))).toThrow(/site\.json: withheld\[0\]\.code: "TS99" is printed in no size or decor row/);
  });

  it("leaves a size row whose every code is withheld out of the sizes fact too", () => {
    const collected = edited(TILE_COLLECTED, (c) =>
      (c.collection.sizes as object[]).push({ size: "10x10 cm", thickness: "8 mm", realSize: null, surfaces: ["natural finish"], colours: ["Alba", "Notte"], codes: { Alba: "TS05", Notte: "TS06" }, sourceUrl: "Journal.pdf#page=4" }),
    );
    const site = { ...TILE_SIDECAR, withheld: ["TS05", "TS06"].map((code) => ({ code, note: `${code} is disputed.` })) };

    expect(digestCollection(input(collected, TILE_SIDECAR)).collection.keyFacts[0]?.value).toBe(`5x30${NBSP}cm - 2”x12” · 10x10${NBSP}cm`);
    expect(digestCollection(input(collected, site)).collection.keyFacts[0]).toEqual({ label: { el: "Μέγεθος", en: "Size" }, value: `5x30${NBSP}cm - 2”x12”` });
  });

  it("leaves out a surface whose every size row is withheld", () => {
    const collected = edited(TILE_COLLECTED, (c) => {
      const [row] = c.collection.sizes as { surfaces: string[]; codes: Record<string, string> }[];
      Object.assign(row ?? {}, { surfaces: ["natural finish"], codes: { Alba: "TS01", Notte: "TS02" } });
      (c.collection.sizes as object[]).push({ size: "10x10 cm", thickness: "8 mm", realSize: null, surfaces: ["RIGATA"], colours: ["Alba", "Notte"], codes: { "Alba Rigata": "TS05", "Notte Rigata": "TS06" }, sourceUrl: "Journal.pdf#page=4" });
    });
    const withheld = ["TS05", "TS06"].map((code) => ({ code, note: `${code} is disputed.` }));
    expect(digestCollection(input(collected, TILE_SIDECAR)).collection.surfaces.map((surface) => surface.id)).toEqual(["natural", "rigata"]);
    expect(digestCollection(input(collected, { ...TILE_SIDECAR, withheld })).collection.surfaces.map((surface) => surface.id)).toEqual(["natural"]);
  });

  it("ties a material image only to the colour and surfaces the sidecar proves", () => {
    const image = { src: "/media/brand-test/tessera/t-p4-1.webp", swatch: "/media/brand-test/tessera/t-p4-1.webp" };
    expect(tile().collection.material).toEqual({ alba: { natural: image, rigata: image } });
  });

  it("states the thickness, the uses the sidecar reads from the collected applications, the format groups and the size", () => {
    const { collection } = tile();

    expect(collection.thickness).toEqual([8]);
    expect(collection.applications).toEqual(["floor", "wall", "outdoor"]);
    expect(collection.formatGroups).toEqual(["brick"]);
    expect(collection.keyFacts).toEqual([{ label: { el: "Μέγεθος", en: "Size" }, value: `5x30${NBSP}cm - 2”x12”` }]);
  });

  it("states the decors as printed in one line, sizes and colours shared, never as products or size rows", () => {
    const { facts } = tile().collection;

    expect(facts).toEqual([
      { el: "2 χρώματα", en: "2 colours" },
      {
        el: `Διακοσμητικά Onda και Riga: 2,5x30${NBSP}cm, σε 3 χρώματα (Alba, Notte, Rosa), γυαλιστερό σμάλτο.`,
        en: `Decorative elements Onda and Riga: 2,5x30${NBSP}cm, in 3 colours (Alba, Notte, Rosa), glossy glaze.`,
      },
    ]);
  });

  it("takes the copy from the sidecar, units joined by a non-breaking space", () => {
    const { collection } = tile();

    expect(collection.summary).toEqual({ el: "Ολόσωμο γρες σε δύο χρώματα.", en: "Full-body stoneware in two colours." });
    expect(collection.intro.en).toBe(`Tessera is a test, 8${NBSP}mm thick. It suits floors.`);
  });

  it("names its source document, the pages read and the date, and marks translated copy for the owner's review", () => {
    const { collection } = tile();

    expect(collection.sources).toEqual([
      { label: "Brand Test Ceramiche, Test Journal (2026), journal (PDF)", file: "scraping/BRAND-TEST/ONE/documents/Journal.pdf", page: "PDF pages 2, 3, 4, 5", retrieved: "2026-11-15" },
    ]);
    expect(collection.unknown).toEqual([
      "No technical values are printed.",
      "The source prints no Greek: the Greek copy of this record translates its English text (Journal.pdf#page=3) and awaits the owner's review.",
    ]);
    expect(collection.flags).toBeUndefined();
  });

  it("frames the chosen photographs, fitted inside 1600 px, with the sidecar's alt text and the printed caption as rows", () => {
    const { media } = tile().collection;

    expect(media.card).toEqual({
      src: "/media/brand-test/tessera/t-p2-1.webp",
      width: 1067,
      height: 1600,
      alt: { el: "Δάπεδο Tessera Alba", en: "Tessera Alba floor" },
      position: "50% 60%",
      rights: "review",
      shown: [
        { role: "floor", product: "TESSERA Alba", size: '5x30 - 2"x12"' },
        { role: "floor", product: "TESSERA Alba Rigata", size: '5x30 - 2"x12"' },
      ],
    });
    expect(media.hero).toMatchObject({ src: "/media/brand-test/tessera/t-p5-1.webp", width: 1600, height: 1000, shown: [{ role: "wall", product: "TESSERA Notte", size: '5x30 - 2"x12"' }] });
  });

  describe("a record with no opening photograph, and a photograph captioned with what it shows (round 17, wave 6)", () => {
    const heroless = edited(TILE_SIDECAR, (s) => delete (s.media as { hero?: unknown }).hero);
    const shows = (name: string) => edited(TILE_SIDECAR, (s) => Object.assign(s.media.card, { shows: { name, proof: "The page that prints the photograph is headed with this name." } }));

    it("writes no hero when the sidecar gives none, and plans no picture for it", () => {
      const digest = digestCollection(input(TILE_COLLECTED, heroless));

      expect("hero" in digest.collection.media).toBe(false);
      expect(() => CollectionSchema.parse(digest.collection)).not.toThrow();
      expect(digest.pictures.map((job) => job.from)).not.toContain("images/t-p5-1.jpeg");
    });

    it("captions a photograph with the name the sidecar gives, as collected.json prints it, in both languages", () => {
      expect(digestCollection(input(TILE_COLLECTED, shows("TESSERA Notte"))).collection.media.card.caption).toEqual({ el: "TESSERA Notte", en: "TESSERA Notte" });
      expect(tile().collection.media.card.caption).toBeUndefined();
    });

    it("refuses a caption collected.json does not print", () => {
      expect(() => digestCollection(input(TILE_COLLECTED, shows("TESSERA Aurora")))).toThrow(/site\.json: media\.card\.shows\.name: "TESSERA Aurora" is not printed in collected\.json/);
    });
  });

  it("plans one picture per file, named after the collected file, never enlarged", () => {
    expect(tile().pictures).toEqual([
      { from: "images/t-p2-1.jpeg", to: "/media/brand-test/tessera/t-p2-1.webp", width: 1067, height: 1600, sourceWidth: 1600, sourceHeight: 2400 },
      { from: "images/t-p4-1.jpeg", to: "/media/brand-test/tessera/t-p4-1.webp", width: 225, height: 315, sourceWidth: 225, sourceHeight: 315 },
      { from: "images/t-p5-1.jpeg", to: "/media/brand-test/tessera/t-p5-1.webp", width: 1600, height: 1000, sourceWidth: 3200, sourceHeight: 2000 },
    ]);
  });

  it("writes the brand record from the brand sidecar", () => {
    const { brand } = tile();

    expect(() => BrandSchema.parse(brand)).not.toThrow();
    expect(brand).toEqual({
      id: "brand-test",
      slug: "brand-test",
      status: "review",
      sources: [{ label: "Brand Test, Test Journal (2026), back cover", file: "scraping/BRAND-TEST/ONE/documents/Journal.pdf", page: "PDF page 12", retrieved: "2026-11-15" }],
      unknown: ["The brand's history is not collected."],
      name: "Brand Test",
      legal: "Brand Test S.p.A.",
      website: "https://www.example.com",
      summary: { el: "Πλακίδια της Brand Test S.p.A.", en: "Tiles by Brand Test S.p.A." },
    });
  });

  it("gives the same output twice, so a rerun rewrites the same files", () => {
    const first = tile();
    const second = tile();

    expect(second).toEqual(first);
    expect(JSON.stringify(second.collection)).toBe(JSON.stringify(first.collection));
  });

  it("does not change its inputs", () => {
    const collected = structuredClone(TILE_COLLECTED);
    const site = structuredClone(TILE_SIDECAR);
    digestCollection(input(collected, site));

    expect(collected).toEqual(TILE_COLLECTED);
    expect(site).toEqual(TILE_SIDECAR);
  });
});

describe("surfaces as the options: a range the source names by texture, one size for all", () => {
  const textures = () => {
    const collected = edited(TILE_COLLECTED, (c) => {
      Object.assign(c.collection, {
        colours: [],
        decors: [],
        surfaces: [
          { name: "PIETRA VENA", description: "texture", swatch: "images/t-p4-1.jpeg", sourceUrl: "Journal.pdf#page=9" },
          { name: "ROCCIA", description: "texture", swatch: "images/t-p4-2.jpeg", sourceUrl: "Journal.pdf#page=9" },
        ],
        sizes: [{ size: "160x320 cm", thickness: "12 mm", realSize: null, surfaces: ["PIETRA VENA", "ROCCIA"], colours: [], codes: {}, sourceUrl: "Journal.pdf#page=9" }],
      });
    });
    const site = edited(TILE_SIDECAR, (s) => {
      Object.assign(s, {
        options: "surfaces",
        optionsGroup: { el: "Υφές", en: "Textures" },
        surfaces: [],
        optionImages: [
          { option: "PIETRA VENA", image: "images/t-p4-1.jpeg", proof: "The name is printed inside the swatch." },
          { option: "ROCCIA", image: "images/t-p4-2.jpeg", proof: "The name is printed inside the swatch." },
        ],
        formatGroups: ["slab"],
      });
      Object.assign(s.copy.intro, { el: "Πλάκες 160x320 cm. Πάχος 12 mm.", en: "Slabs of 160x320 cm. 12 mm thick." });
    });
    return digestCollection(input(collected, site)).collection;
  };

  it("takes the surfaces as the options, each with the swatch the sidecar proves and the source's word as its group", () => {
    expect(textures().colours).toEqual([
      { id: "pietra-vena", name: "PIETRA VENA", swatch: "/media/brand-test/tessera/t-p4-1.webp", status: "documented", group: { el: "Υφές", en: "Textures" } },
      { id: "roccia", name: "ROCCIA", swatch: "/media/brand-test/tessera/t-p4-2.webp", status: "documented", group: { el: "Υφές", en: "Textures" } },
    ]);
    expect(textures().surfaces).toEqual([]);
  });

  it("writes the one size under no surface, with no code since none is printed", () => {
    const collection = textures();

    expect(collection.formats).toEqual({ _: [{ format: `160x320${NBSP}cm`, thickness: 12, codes: {} }] });
    expect(collection.thickness).toEqual([12]);
    expect(collection.material).toEqual({});
  });
});

describe("a minimal collection: one captioned photograph and a use", () => {
  const minimal = () => digestCollection(input(MINIMAL_COLLECTED, MINIMAL_SIDECAR, BRAND_SIDECAR, "scraping/BRAND-TEST/ROTTA"));

  it("leaves every list empty that the source gives nothing for", () => {
    const { collection } = minimal();

    expect(() => CollectionSchema.parse(collection)).not.toThrow();
    expect(collection).toMatchObject({ colours: [], surfaces: [], formats: {}, material: {}, thickness: [], keyFacts: [], facts: [], formatLegend: [], formatGroups: [], downloads: [] });
    expect(collection.applications).toEqual(["floor"]);
    expect(collection.enquiry).toEqual({ types: ["info"] });
  });

  it("reads a caption without a size as one row with no size, and plans the one file once", () => {
    const { collection, pictures } = minimal();

    expect(collection.media.hero?.shown).toEqual([{ role: "floor", product: "ROTTA Pietra", size: null }]);
    expect(pictures).toHaveLength(1);
  });
});

// A thickness the maker prints in another unit or in another order («10 cm», «mm. 15 (nobile 4 mm.)*») is stored and
// shown as printed, never converted, since the site shows a maker's values as printed; one printed «N mm» is stored as
// its number, as the records keep a thickness in millimetres.
describe("a thickness printed in another unit or order", () => {
  it.each([
    ["0,8 cm", `0,8${NBSP}cm`],
    ["mm. 15 (nobile 4 mm.)*", `mm. 15 (nobile 4${NBSP}mm.)*`],
    ["10 cm", `10${NBSP}cm`],
  ])("keeps %s as printed in the size row, the surface and the collection, its figure joined to its unit", (printed, shown) => {
    // The fixture's introduction quotes «8 mm», which these rows do not print: it leaves the thickness out.
    const site = edited(TILE_SIDECAR, (s) => Object.assign(s.copy, { intro: { el: s.copy.intro.el.replace(", πάχους 8 mm", ""), en: s.copy.intro.en.replace(", 8 mm thick", "") } }));
    const { collection } = digestCollection(input(edited(TILE_COLLECTED, (c) => c.collection.sizes.forEach((row) => Object.assign(row, { thickness: printed }))), site));
    const rows = Object.values(collection.formats).flat();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.thickness).toBe(shown);
    expect(collection.thickness).toEqual([shown]);
    for (const surface of collection.surfaces) expect(surface.thickness.every((value) => value === shown)).toBe(true);
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
  });

  it("still stores one printed «N mm» as its number", () => {
    const { collection } = tile();
    expect(Object.values(collection.formats).flat().every((row) => typeof row.thickness === "number")).toBe(true);
  });
});

// A collected list printed for the maker's whole range (Euval Matheria), which no source ties to this collection, is
// shown by nothing in the record; the sidecar names the list and the reason, which goes to the record's unknown.
describe("lists printed for the maker's whole range", () => {
  it("shows no size row and no surface of a list the sidecar names as the brand's, and says why in unknown", () => {
    // The copy may not quote a brand-wide value either: the fixture's «8 mm» goes.
    const site = edited(TILE_SIDECAR, (s) =>
      Object.assign(s, {
        surfaces: [],
        optionImages: [],
        copy: { ...s.copy, intro: { el: s.copy.intro.el.replace(", πάχους 8 mm", ""), en: s.copy.intro.en.replace(", 8 mm thick", "") } },
        brandWide: { surfaces: "The maker's surfaces for all its terrazzo.", sizes: "The maker's sizes for all its terrazzo." },
      }),
    );
    const { collection } = digestCollection(input(TILE_COLLECTED, site));
    expect(collection.formats).toEqual({});
    expect(collection.surfaces).toEqual([]);
    expect(collection.thickness).toEqual([]);
    expect(collection.unknown).toEqual(expect.arrayContaining(["The maker's surfaces for all its terrazzo.", "The maker's sizes for all its terrazzo."]));
  });

  it("refuses a brand-wide list collected.json does not print", () => {
    const site = edited(MINIMAL_SIDECAR, (s) => Object.assign(s, { brandWide: { sizes: "None printed." } }));
    expect(() => digestCollection(input(MINIMAL_COLLECTED, site))).toThrow(/site\.json: brandWide\.sizes: collected\.json prints no sizes/);
  });
});

// A size row the maker names («SUPERDOGHE 260», Original Parquet Impregnati) shows its name; a row whose own sources
// disagree is withheld by name, the reason going to unknown; a footnote mark printed in the sizes is explained in the
// format legend, in words collected.json prints.
describe("named size rows, withheld formats and the format legend", () => {
  const second = { size: "10x30 cm", thickness: "8 mm", realSize: null, surfaces: ["natural finish"], colours: ["Alba"], codes: {}, sourceUrl: "Journal.pdf#page=4" };
  const named = edited(TILE_COLLECTED, (c) => {
    Object.assign(c.collection.sizes[0]!, { name: "LISTELLO", size: "5x30 cm* - 2”x12”" });
    c.collection.sizes.push({ ...second, name: "DOUBT" } as never);
    Object.assign(c.collection, { formatNotes: { en: ["* Nominal size, test note"] } });
  });
  const site = (extra: object) => edited(TILE_SIDECAR, (s) => Object.assign(s, { leftOut: { ...(s as { leftOut?: Record<string, string> }).leftOut, "collection.formatNotes": "Shown as the format legend." } }, extra));

  // A row's label is a badge of the format legend (an integrity rule, lib/content/integrity/keys.ts): a printed name is
  // no badge, so it leads the row's size instead.
  it("puts each row's printed name before its size, never in its label, and drops a withheld one, naming why in unknown", () => {
    const { collection } = digestCollection(input(named, site({ withheldFormats: [{ name: "DOUBT", note: "Its length differs between the pages." }] })));
    const rows = Object.values(collection.formats).flat();
    expect(rows.map((row) => row.format)).toEqual([`LISTELLO: 5x30${NBSP}cm* - 2”x12”`, `LISTELLO: 5x30${NBSP}cm* - 2”x12”`]);
    expect(rows.map((row) => row.label)).toEqual([undefined, undefined]);
    expect(collection.unknown).toContain("Its length differs between the pages.");
  });

  it("states the sizes as printed in the size key fact, without the rows' names", () => {
    const { collection } = digestCollection(input(named, site({ withheldFormats: [{ name: "DOUBT", note: "x" }] })));
    const value = collection.keyFacts.find((fact) => fact.label.en === "Size")?.value;
    expect(typeof value === "string" ? value.replace(/\u00a0/g, " ") : value).toBe("5x30 cm* - 2”x12”");
  });

  it("explains a footnote mark of the sizes in the format legend", () => {
    const legend = [{ badge: "*", meaning: { el: "Ονομαστικό μέγεθος, σημείωση δοκιμής", en: "Nominal size, test note" } }];
    const { collection } = digestCollection(input(named, site({ withheldFormats: [{ name: "DOUBT", note: "x" }], formatLegend: legend })));
    expect(collection.formatLegend).toEqual(legend);
  });

  it.each([
    ["a withheld format no row names", { withheldFormats: [{ name: "NONE", note: "x" }] }, /site\.json: withheldFormats\[0\]\.name: no size row of collected\.json is named "NONE"/],
    ["a legend mark no size prints", { formatLegend: [{ badge: "†", meaning: { el: "α", en: "Nominal size, test note" } }] }, /site\.json: formatLegend\[0\]\.badge: "†" is printed in no size or thickness/],
    ["a legend meaning the source does not print", { formatLegend: [{ badge: "*", meaning: { el: "α", en: "Invented" } }] }, /site\.json: formatLegend\[0\]\.meaning\.en: "Invented" is not printed in collected\.json/],
  ])("refuses %s", (_, extra, message) => {
    expect(() => digestCollection(input(named, site(extra)))).toThrow(message);
  });
});

// A collected list whose sources disagree (4Design's three finish lists) is withheld whole, the reason in unknown.
describe("a list withheld while its sources disagree", () => {
  it("shows no entry of the withheld list and says why in unknown", () => {
    const collected = edited(FAMILY_COLLECTED, () => undefined);
    const site = edited(FAMILY_SIDECAR, (s) => Object.assign(s, { optionImages: [], withheldLists: { finishes: "The three finish lists disagree." } }));
    const { collection } = digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, "scraping/TAP-TEST/RIVO"));
    expect(collection.colours).toEqual([]);
    expect(collection.unknown).toContain("The three finish lists disagree.");
  });
});

describe("refusals: the digest stops, naming the file and the field", () => {
  const refuse = (collected: unknown, site: unknown) => () => digestCollection(input(collected, site));

  it.each([
    ["a code whose label names no colour × surface", edited(TILE_COLLECTED, (c) => Object.assign(c.collection.sizes[0]!.codes, { "Alba Lucida": "TS09" })), TILE_SIDECAR, /collected\.json: collection\.sizes\[0\]\.codes: "Alba Lucida" names no colour × surface/],
    ["a thickness with no unit", edited(TILE_COLLECTED, (c) => Object.assign(c.collection.sizes[0]!, { thickness: "15" })), TILE_SIDECAR, /collected\.json: collection\.sizes\[0\]\.thickness: "15" prints no unit \(mm or cm\)/],
    ["a technical table with no columns in the sidecar", edited(TILE_COLLECTED, (c) => Object.assign(c.collection, { technical: [{ label: "slip", value: "R10" }] })), TILE_SIDECAR, /site\.json: technical: collected\.json prints 1 technical row; give technical/],
    ["a decor with codes and no decorProducts", edited(TILE_COLLECTED, (c) => Object.assign(c.collection.decors[0]!, { codes: { Alba: "D1" } })), TILE_SIDECAR, /collected\.json: collection\.decors\[0\]\.codes: .*give decorProducts/],
    ["an absolute image path outside the collection folder", edited(TILE_COLLECTED, (c) => Object.assign(c.collection.images[0]!, { file: "C:/Users/x/images/t-p2-1.jpeg" })), TILE_SIDECAR, /collected\.json: collection\.images\[0\]\.file: .*not inside scraping\/BRAND-TEST\/TESSERA/],
    ["an option image for an option that does not exist", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s.optionImages[0]!, { option: "Albo" })), /site\.json: optionImages\[0\]\.option: "Albo" is not an option of collected\.json \(Alba, Notte\)/],
    ["an option image that is not a collected image", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s.optionImages[0]!, { image: "images/none.jpeg" })), /site\.json: optionImages\[0\]\.image: "images\/none\.jpeg" is not an image of collected\.json/],
    ["a printed word with no Greek", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s, { glossary: {} })), /site\.json: glossary: no Greek for "glossy glaze"/],
    ["an introduction of three sentences", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s.copy.intro, { en: "One. Two. Three." })), /site\.json: copy\.intro\.en: 3 sentences; an introduction has two at most/],
    ["prestige wording", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s.copy.summary, { en: "Premium stoneware." })), /site\.json: copy\.summary\.en: "premium" describes prestige/],
    ["a measure the source does not print", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => s.facts.push({ el: "160x320 cm", en: "160x320 cm" })), /site\.json: facts\[1\]\.el: "160x320 cm" is not printed in collected\.json/],
    ["a collected use with no entry", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => s.applications.pop()), /site\.json: applications: "outdoor use \(text\)" of collected\.json has no entry/],
    ["a use the source does not print", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => s.applications.push({ from: "pools", as: ["pool"] })), /site\.json: applications\[3\]\.from: "pools" is not an application of collected\.json/],
    ["a caption role with no system role", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s, { roles: { FLOOR: "floor" } })), /site\.json: roles: no system role for the printed role "WALL"/],
    ["a correction to a value not printed elsewhere", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s.media.card.fixes[0]!, { use: "5x31" })), /site\.json: media\.card\.fixes\[0\]\.use: "5x31" is not printed elsewhere in collected\.json/],
    ["a correction to text the caption does not hold", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s.media.card.fixes[0]!, { printed: "7x7" })), /site\.json: media\.card\.fixes\[0\]\.printed: "7x7" is not in the caption of images\/t-p2-1\.jpeg/],
    ["a photograph that is not collected", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s.media.hero, { file: "images/none.jpeg" })), /site\.json: media\.hero\.file: "images\/none\.jpeg" is not an image of collected\.json/],
    ["a category the site does not have", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s, { category: "floors" })), /site\.json: category: "floors" is not a site category \(tiles, taps\)/],
    ["a sub-category of another category", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s, { sub: "wc" })), /site\.json: sub: "wc" is not a sub-category of tiles \(bricklane, stone\)/],
    ["a slug without the brand's prefix", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => Object.assign(s, { slug: "tessera" })), /site\.json: slug: "tessera" must begin with "brand-test-"/],
    ["a collected surface the sidecar leaves out", TILE_COLLECTED, edited(TILE_SIDECAR, (s) => s.surfaces.pop()), /site\.json: surfaces: the collected surface "RIGATA" has no entry/],
  ])("refuses %s", (_, collected, site, message) => {
    expect(refuse(collected, site)).toThrow(message);
  });
});

describe("the boundary: collected.json and the sidecar are validated as they are read", () => {
  it("names the file and the field of a value of the wrong form", () => {
    expect(() => parseSiteSidecar({ ...TILE_SIDECAR, slug: "Bad Slug" }, "scraping/X/Y/data/site.json")).toThrow(/scraping\/X\/Y\/data\/site\.json: slug: /);
    expect(() => parseSiteSidecar({ ...TILE_SIDECAR, colour: "x" }, "scraping/X/Y/data/site.json")).toThrow(/site\.json: .*colour/);
    expect(() => parseCollected(edited(TILE_COLLECTED, (c) => Object.assign(c.collection, { name: "" })), "scraping/X/Y/data/collected.json")).toThrow(/collected\.json: collection\.name: /);
    expect(() => parseCollected({ ...TILE_COLLECTED, retrieved: "15/11/2026" }, "scraping/X/Y/data/collected.json")).toThrow(/collected\.json: retrieved: /);
  });
});
