// Round 17, wave 5 (Antonio Lupi): two record fields for what a maker prints as neither a range nor products. Street's
// sheet prints configurations, one per page: the record keeps them as a table, each value as printed, and says when the
// table is not yet complete. Collage prints model codes only in photograph captions: the record keeps each code as printed
// with the photographs whose caption names it (empty frames while the photographs are not on file), and its builds.
import { describe, expect, it } from "vitest";
import { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, input, MINIMAL_COLLECTED, MINIMAL_SIDECAR } from "./fixtures.ts";

const ROWS = [
  { pdfPage: 1, article: "RIVA240 prof. 40 + RIVA4045 prof. 40", materialEn: "Marble as per our samples.", overflowEn: "NO", labels: ["LAVABO DECENTRATO", "OFF CENTER SINK"] },
  { pdfPage: 2, article: "RIVA247 prof. 47", materialEn: "Marble as per our samples.", overflowEn: "NO", labels: [] },
];
const CONFIGURATIONS = {
  source: { el: "Τεχνικό φύλλο, σελίδες 1 και 2", en: "Technical sheet, pages 1 and 2" },
  complete: false,
  note: { el: "Οι σελίδες 41 έως 46 δεν έχουν διαβαστεί.", en: "Pages 41 to 46 are not read yet." },
  columns: [
    { value: "pdfPage", label: { el: "Σελίδα", en: "Page" } },
    { value: "article", label: { el: "Κωδικοί", en: "Articles" } },
    { value: "materialEn", label: { el: "Υλικό", en: "Material" } },
    { value: "overflowEn", label: { el: "Υπερχείλιση", en: "Overflow" } },
    { value: "labels", label: { el: "Εκδοχή", en: "Version" } },
  ],
};
const withRows = edited(MINIMAL_COLLECTED, (c) => Object.assign(c.collection, { configurations: ROWS }));
const configured = (extra: object = {}) => edited(MINIMAL_SIDECAR, (s) => Object.assign(s, { configurations: { ...CONFIGURATIONS, ...extra } }));

describe("a table of configurations", () => {
  it("keeps each row as printed, in the columns the sidecar names, and says the table is not complete", () => {
    const { collection } = digestCollection(input(withRows, configured()));
    expect(collection.configurations).toEqual({
      source: CONFIGURATIONS.source,
      complete: false,
      note: CONFIGURATIONS.note,
      columns: CONFIGURATIONS.columns.map(({ value, label }) => ({ key: value, label })),
      rows: [
        { cells: { pdfPage: "1", article: "RIVA240 prof. 40 + RIVA4045 prof. 40", materialEn: "Marble as per our samples.", overflowEn: "NO", labels: "LAVABO DECENTRATO · OFF CENTER SINK" } },
        { cells: { pdfPage: "2", article: "RIVA247 prof. 47", materialEn: "Marble as per our samples.", overflowEn: "NO", labels: null } },
      ],
    });
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
  });

  it.each([
    ["rows with no sidecar entry", withRows, MINIMAL_SIDECAR, /site\.json: configurations: collected\.json prints 2 configurations; give configurations/],
    ["a column no row prints", withRows, configured({ columns: [{ value: "nothing", label: { el: "α", en: "a" } }] }), /site\.json: configurations\.columns\[0\]\.value: no configuration prints "nothing"/],
    ["an incomplete table without its note", withRows, edited(configured(), (s) => delete (s as unknown as { configurations: { note?: unknown } }).configurations.note), /site\.json: configurations\.note: a table that is not complete says why/],
  ])("refuses %s", (_, collected, site, message) => {
    expect(() => digestCollection(input(collected, site))).toThrow(message);
  });
});

const MODELS = [
  { code: "RIVA353W", images: ["images/r-p10-1.jpeg"] },
  { code: "riva225", images: [] },
];
const VERSIONS = [{ name: "3 STRATI / 3 LAYERS", frameThickness: { it: "5,4 cm", en: "5.4 cm" } }];
const CODES = {
  source: { el: "Λεζάντες των φωτογραφιών", en: "The photographs' captions" },
  note: { el: "Οι φωτογραφίες δεν έχουν ληφθεί ακόμη.", en: "The photographs are not on file yet." },
  photos: "pending",
  builds: [{ version: "3 STRATI / 3 LAYERS", name: { el: "3 στρώσεις", en: "3 layers" }, facts: [{ el: "Πάχος πλαισίου 5,4 cm", en: "Frame thickness 5.4 cm" }] }],
};
const withModels = edited(MINIMAL_COLLECTED, (c) => Object.assign(c.collection, { models: MODELS, versions: VERSIONS }));
const coded = (extra: object = {}) => edited(MINIMAL_SIDECAR, (s) => Object.assign(s, { codes: { ...CODES, ...extra } }));

describe("codes printed in captions, and builds", () => {
  it("keeps each code as printed with its photographs as empty frames while they are pending, and the builds", () => {
    const { collection, pictures } = digestCollection(input(withModels, coded()));
    expect(collection.codes?.codes.map((entry) => entry.code)).toEqual(["RIVA353W", "riva225"]);
    const [photo] = collection.codes?.codes[0]?.photos ?? [];
    expect(photo).toMatchObject({ src: null, width: null, height: null, caption: { el: "FLOOR: ROTTA Pietra", en: "FLOOR: ROTTA Pietra" } });
    expect(collection.codes?.codes[1]?.photos).toEqual([]);
    expect(collection.codes?.builds).toEqual([{ name: CODES.builds[0]!.name, facts: CODES.builds[0]!.facts }]);
    expect(collection.codes?.note).toEqual(CODES.note);
    expect(pictures.filter((job) => job.from.endsWith("r-p10-1.jpeg")).length).toBeLessThanOrEqual(1);
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
  });

  it.each([
    ["codes with no sidecar entry", withModels, MINIMAL_SIDECAR, /site\.json: codes: collected\.json prints 2 codes; give codes/],
    ["a build the source does not print", withModels, coded({ builds: [{ version: "4 LAYERS", name: { el: "α", en: "a" }, facts: [] }] }), /site\.json: codes\.builds\[0\]\.version: no version of collected\.json is "4 LAYERS"/],
    ["a build fact with an unprinted measure", withModels, coded({ builds: [{ version: "3 STRATI / 3 LAYERS", name: { el: "α", en: "a" }, facts: [{ el: "6 cm", en: "6 cm" }] }] }), /site\.json: codes\.builds\[0\]\.facts\[0\]\.el: "6 cm" is not printed in collected\.json/],
  ])("refuses %s", (_, collected, site, message) => {
    expect(() => digestCollection(input(collected, site))).toThrow(message);
  });
});
