// Colour charts a maker prints as pictures (Zebis's Smile has four), shown as a captioned row of pictures by the
// owner's decision. A collection record may hold them, each a picture captioned with the chart's printed heading; an
// option printed on a chart names it. The integrity pass checks that each named chart is one of the record's, and the
// view gives the page each chart with the codes it prints, in the page's language. A record without charts has none in
// its view, and its options name none. Every value here is a test value.
import { describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { CollectionSchema } from "@/lib/content/schemas/records";
import { checkContent } from "@/lib/content/sources/load";
import { createMemorySource } from "@/lib/content/sources/memory";
import { contentFiles, memoryPublicFiles, setIn } from "./fixtures";
import type { Files } from "./fixtures";

const COLLECTION = "collections/brand-a-collection-1.json";
const PRODUCT = "products/brand-a-product-1.json";
const CHART_1 = "/media/brand-a/collection-1/chart-one.webp";
const CHART_2 = "/media/brand-a/collection-1/chart-two.webp";
const PUBLIC = memoryPublicFiles({ [CHART_1]: { size: 1, width: 480, height: 1045 }, [CHART_2]: { size: 1, width: 480, height: 1045 } });

const chart = (id: string, src: string | null, caption: { el: string; en: string } | undefined) => ({
  id,
  image: { src, width: src === null ? null : 480, height: src === null ? null : 1045, alt: { el: `Χρωματολόγιο ${id}`, en: `Colour chart ${id}` }, ...(caption === undefined ? {} : { caption }), rights: "review" },
});

/** The valid set with two charts on the first collection, its first colour on the second chart. */
function withCharts(): Files {
  let files = setIn(contentFiles(), COLLECTION, ["charts"], [chart("one", CHART_1, { el: "Χρώματα λάκας", en: "Lacquer colours" }), chart("two", CHART_2, { el: "Μελαμίνες", en: "Melamines" })]);
  files = setIn(files, COLLECTION, ["colours", 0, "chart"], "two");
  return files;
}

const found = (files: Files) => checkContent(files, { publicFiles: PUBLIC }).problems.map(({ file, path, rule }) => ({ file, path, rule }));

describe("the record", () => {
  const record = (files: Files) => CollectionSchema.safeParse(files[COLLECTION]);

  it("holds colour charts, each a captioned picture, and an option names the chart it is printed on", () => {
    expect(record(withCharts()).success).toBe(true);
  });

  it.each([
    ["a chart without its file", chart("one", null, { el: "Χρώματα", en: "Colours" }), "image.src", "a chart is shown whole: it needs its file"],
    ["a chart without its printed heading as the caption", chart("one", CHART_1, undefined), "image.caption", "a chart is captioned with its printed heading"],
  ])("refuses %s", (_, entry, path, message) => {
    const result = record(setIn(contentFiles(), COLLECTION, ["charts"], [entry]));
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => [issue.path.join("."), issue.message])).toContainEqual([`charts.0.${path}`, message]);
  });

  it("refuses an empty list of charts, and a chart id that is no slug", () => {
    expect(record(setIn(contentFiles(), COLLECTION, ["charts"], [])).success).toBe(false);
    expect(record(setIn(contentFiles(), COLLECTION, ["charts"], [chart("Chart One", CHART_1, { el: "Χρώματα", en: "Colours" })])).success).toBe(false);
  });
});

describe("the integrity pass (rule 3)", () => {
  it("accepts options that name the record's own charts", () => {
    expect(found(withCharts())).toEqual([]);
  });

  it("names an option whose chart the record does not hold, a chart id used twice, and a product finish that names a chart", () => {
    let files = setIn(withCharts(), COLLECTION, ["colours", 1, "chart"], "three");
    files = setIn(files, COLLECTION, ["charts", 1, "id"], "one");
    files = setIn(files, PRODUCT, ["finishes", 0, "chart"], "one");
    expect(found(files)).toEqual([
      { file: COLLECTION, path: "charts[1].id", rule: "rule-3" },
      { file: COLLECTION, path: "colours[0].chart", rule: "rule-3" },
      { file: COLLECTION, path: "colours[1].chart", rule: "rule-3" },
      { file: PRODUCT, path: "finishes[0].chart", rule: "rule-3" },
    ]);
  });
});

describe("the view", () => {
  const api = (files: Files) => createContentApi(createMemorySource(files, { publicFiles: PUBLIC }), { stage: "review" });

  it("gives the page each chart in its language, captioned, with the codes it prints in the record's order", async () => {
    const greek = await api(withCharts()).getCollection("el", "brand-a-collection-1");
    expect(greek?.charts).toEqual([
      { id: "one", image: { src: CHART_1, width: 480, height: 1045, alt: "Χρωματολόγιο one", caption: "Χρώματα λάκας" }, codes: [] },
      { id: "two", image: { src: CHART_2, width: 480, height: 1045, alt: "Χρωματολόγιο two", caption: "Μελαμίνες" }, codes: ["[PLACEHOLDER] Option colour-1"] },
    ]);
    expect(greek?.colours.map((colour) => colour.chart)).toEqual(["two", undefined]);
    const english = await api(withCharts()).getCollection("en", "brand-a-collection-1");
    expect(english?.charts?.map((entry) => [entry.image.alt, entry.image.caption])).toEqual([
      ["Colour chart one", "Lacquer colours"],
      ["Colour chart two", "Melamines"],
    ]);
  });

  it("gives a record without charts none, and its options no chart", async () => {
    const view = await api(contentFiles()).getCollection("el", "brand-a-collection-1");
    expect(view).not.toHaveProperty("charts");
    expect(view?.colours.every((colour) => !("chart" in colour))).toBe(true);
  });
});
