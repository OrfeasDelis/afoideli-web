// Round 17, wave 6 (Zebis Smile; the owner's answer of 22 November, «Show them as a captioned row of pictures»): colour charts
// a maker prints as pictures become the collection record's charts. collected.json lists each chart (`materialCharts`) with
// the headings and codes read from its picture; the sidecar gives each its id, its alt text and its caption, the printed
// headings in sentence case, checked against them: the Greek against the chart's own headings, the English against the
// headings the collected palette prints over the same codes. Every code a chart prints is an option of the record, which
// names the chart. A collection whose sidecar maps no chart is unchanged. Every value here is invented.
import { describe, expect, it } from "vitest";
import { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const LACQUER = "LACQUER COLOURS OF FURNITURE";
const MELAMINE = "MELAMINES OF FURNITURE";
const WHITE = "WHITE SURFACES";

/** A palette of codes in printed groups, two charts that print them, each chart a picture of the collection. */
const COLLECTED = edited(FAMILY_COLLECTED, (c) => {
  Object.assign(c.collection, {
    finishes: [
      { name: "M3800", code: "M3800", swatch: null, sourceUrl: "https://www.example.org/rivo", group: MELAMINE },
      { name: "L1013", code: "L1013", swatch: null, sourceUrl: "https://www.example.org/rivo", group: LACQUER },
      { name: "L9005", code: "L9005", swatch: null, sourceUrl: "https://www.example.org/rivo", group: LACQUER },
      { name: "S1000", code: "S1000", swatch: null, sourceUrl: "https://www.example.org/rivo", group: WHITE },
    ],
    images: [
      ...c.collection.images,
      { file: "images/chart__laka.jpg", url: null, pageUrl: null, sourceUrl: "https://www.example.org/rivo", kind: "chart", caption: "Λάκα", width: 480, height: 1045 },
      { file: "images/chart__melamini.jpg", url: null, pageUrl: null, sourceUrl: "https://www.example.org/rivo", kind: "chart", caption: "Μελαμίνη", width: 480, height: 1045 },
    ],
    materialCharts: [
      { name: "Λάκα", file: "images/chart__laka.jpg", readFromPicture: { headings: ["ΧΡΩΜΑΤΑ ΛΑΚΑΣ", "ΕΠΙΠΛΩΝ ΣΕ ΓΥΑΛΙΣΤΕΡΟ Ή ΜΑΤ"], codes: ["L1013", "L9005", "S1000"] } },
      { name: "Μελαμίνη", file: "images/chart__melamini.jpg", readFromPicture: { headings: ["ΜΕΛΑΜΙΝΕΣ", "ΕΠΙΠΛΩΝ"], codes: ["M3800"] } },
    ],
  });
  c.products[0]!.finishes = [];
});

const LAKA = {
  file: "images/chart__laka.jpg",
  id: "laka",
  alt: { el: "Χρωματολόγιο λάκας: λωρίδες χρωμάτων με τους κωδικούς τους", en: "Lacquer colour chart: colour bands with their codes" },
  caption: { el: "Χρώματα λάκας επίπλων σε γυαλιστερό ή ματ", en: "Lacquer colours of furniture · White surfaces" },
};
const MELAMINI = {
  file: "images/chart__melamini.jpg",
  id: "melamini",
  alt: { el: "Χρωματολόγιο μελαμινών", en: "Melamine colour chart" },
  caption: { el: "Μελαμίνες επίπλων", en: "Melamines of furniture" },
};

const sidecar = (charts: readonly unknown[] = [LAKA, MELAMINI], leftOut: Readonly<Record<string, string>> = {}) =>
  edited(FAMILY_SIDECAR, (s) => Object.assign(s, { optionImages: [], charts, leftOut }));

const digest = (site: unknown, collected: unknown = COLLECTED) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

describe("colour charts printed as pictures", () => {
  it("become the record's charts, captioned, in the order of the options they print, each written as a picture", () => {
    const { collection, pictures } = digest(sidecar());
    expect(collection.charts).toEqual([
      {
        id: "melamini",
        image: { src: "/media/tap-test/rivo/chart-melamini.webp", width: 480, height: 1045, alt: MELAMINI.alt, caption: MELAMINI.caption, rights: "review" },
      },
      {
        id: "laka",
        image: { src: "/media/tap-test/rivo/chart-laka.webp", width: 480, height: 1045, alt: LAKA.alt, caption: LAKA.caption, rights: "review" },
      },
    ]);
    expect(pictures.map((job) => job.to)).toEqual(expect.arrayContaining(["/media/tap-test/rivo/chart-laka.webp", "/media/tap-test/rivo/chart-melamini.webp"]));
    expect(() => CollectionSchema.parse(collection)).not.toThrow();
  });

  it("gives every option the chart that prints it", () => {
    const { collection } = digest(sidecar());
    expect(collection.colours.map((option) => [option.name, option.chart])).toEqual([
      ["M3800", "melamini"],
      ["L1013", "laka"],
      ["L9005", "laka"],
      ["S1000", "laka"],
    ]);
  });

  it("says in unknown that the captions set the printed headings in sentence case", () => {
    expect(digest(sidecar()).collection.unknown).toContain(
      "The colour charts' captions set their printed headings in sentence case (data/site.json): the Greek the charts' own, the English the headings the collected palette prints over the same codes; collected.json keeps the printed capitals.",
    );
  });

  it("leaves a collection whose sidecar maps no chart as it was, the charts named in leftOut", () => {
    const { collection } = digest(sidecar([], { "collection.materialCharts": "Not shown.", "collection.finishes[].group": "Not shown." }));
    expect(collection).not.toHaveProperty("charts");
    expect(collection.colours.every((option) => option.chart === undefined)).toBe(true);
  });

  it.each([
    ["a chart collected.json does not list", [LAKA, MELAMINI, { ...MELAMINI, file: "images/rivo-scene.jpg", id: "scene" }], /site\.json: charts\[2\]\.file: "images\/rivo-scene\.jpg" is not a chart of collected\.json \(images\/chart__laka\.jpg, images\/chart__melamini\.jpg\)/u],
    ["a collected chart it leaves out", [LAKA], /site\.json: charts: collected\.json prints the chart images\/chart__melamini\.jpg; give it an entry/u],
    ["a chart given twice", [LAKA, MELAMINI, LAKA], /site\.json: charts\[2\]\.file: "images\/chart__laka\.jpg" is given twice/u],
    ["a Greek caption that is not the chart's printed heading", [{ ...LAKA, caption: { ...LAKA.caption, el: "Χρώματα λάκας σε γυαλιστερό ή ματ" } }, MELAMINI], /site\.json: charts\[0\]\.caption\.el: its letters and digits are not the printed ones/u],
    ["an English caption that is not the palette's headings over the chart's codes", [{ ...LAKA, caption: { ...LAKA.caption, en: "Lacquer colours of furniture" } }, MELAMINI], /site\.json: charts\[0\]\.caption\.en: its letters and digits are not the printed ones/u],
  ])("refuses %s", (_, charts, message) => {
    expect(() => digest(sidecar(charts))).toThrow(message);
  });

  it("refuses a chart code that is no option of the record, and a code printed on two charts", () => {
    const stray = edited(COLLECTED, (c) => {
      (c.collection as unknown as { materialCharts: { readFromPicture: { codes: string[] } }[] }).materialCharts[1]!.readFromPicture.codes.push("M9999");
    });
    expect(() => digest(sidecar(), stray)).toThrow(/collected\.json: collection\.materialCharts\[1\]\.readFromPicture\.codes: "M9999" is not an option of the record/u);
    const twice = edited(COLLECTED, (c) => {
      (c.collection as unknown as { materialCharts: { readFromPicture: { codes: string[] } }[] }).materialCharts[1]!.readFromPicture.codes.push("L1013");
    });
    expect(() => digest(sidecar(), twice)).toThrow(/collected\.json: collection\.materialCharts\[1\]\.readFromPicture\.codes: "L1013" is printed on two charts/u);
  });

  it("refuses a chart whose codes the palette prints under no heading, so its English caption has nothing to transcribe", () => {
    const bare = edited(COLLECTED, (c) => {
      Object.assign(c.collection, { finishes: c.collection.finishes.map((finish) => (finish.name === "M3800" ? { name: finish.name, code: finish.code, swatch: null, sourceUrl: finish.sourceUrl } : finish)) });
    });
    expect(() => digest(sidecar(), bare)).toThrow(/site\.json: charts\[1\]\.caption\.en: the palette prints no heading over "M3800"/u);
  });

  it("refuses charts a collector listed when the sidecar neither maps them nor names them in leftOut", () => {
    expect(() => digest(sidecar([], {}))).toThrow(/site\.json: leftOut: collected\.json prints collection\.materialCharts, which the record does not show/u);
  });
});
