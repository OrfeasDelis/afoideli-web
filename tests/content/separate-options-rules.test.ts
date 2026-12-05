// A product's articles sold separately (ProductOption.separate: a handle or a rosette the product takes, which its
// maker sells as an article of its own): the rules that keep such a record honest, through checkContent, the pipeline
// npm run content:check and the agent API share, and through the agent API's own validation. An article sold
// separately names its group, the list the sheet draws it in; the flag is true or left out; only a product's options
// carry it, never a collection's colours; a group is wholly sold separately or wholly the product's own, in each
// language, since the sheet groups options by their group's name in the page's language; a size's code names one of
// the product's own finishes; an article sold separately names no photograph of the product, since choosing it leaves
// the stage as it is. A product all of whose options are sold separately is accepted, as a product without finishes
// is. Every value is a test value.
import { describe, expect, it } from "vitest";
import type { Operation } from "@/lib/agent-api/changeset-model";
import { validateOverlay } from "@/lib/agent-api/overlay";
import { apiSchema } from "@/lib/agent-api/schema-doc";
import { checkContent } from "@/lib/content/sources/load";
import { contentFiles, memoryPublicFiles, setIn } from "./fixtures";
import type { Files } from "./fixtures";

const PRODUCT = "products/brand-a-product-1.json";
const COLLECTION = "collections/brand-a-collection-1.json";
const HANDLE = { el: "[PLACEHOLDER] Λαβή", en: "[PLACEHOLDER] Handle" };

function found(files: Files): { file: string; path: string; rule: string }[] {
  return checkContent(files).problems.map(({ file, path, rule }) => ({ file, path, rule }));
}

function messages(files: Files): string[] {
  return checkContent(files).problems.map((p) => p.message);
}

/** Product A1 (finishes finish-1 and finish-2; its one size coded for finish-1) with finish-2 an article sold separately. */
function withHandle(files: Files = contentFiles()): Files {
  return setIn(setIn(files, PRODUCT, ["finishes", 1, "group"], HANDLE), PRODUCT, ["finishes", 1, "separate"], true);
}

describe("the flag", () => {
  it("marks an option an article sold separately when it names its group, and GET /schema names it", () => {
    expect(found(withHandle())).toEqual([]);
    const product = apiSchema() as { records: { product: { properties: { finishes: { items: { properties: Record<string, unknown> } } } } } };
    expect(product.records.product.properties.finishes.items.properties.separate).toMatchObject({ const: true });
  });

  it("refuses an article sold separately that names no group: the sheet draws it in its group's list", () => {
    const files = setIn(contentFiles(), PRODUCT, ["finishes", 1, "separate"], true);
    expect(found(files)).toEqual([{ file: PRODUCT, path: "finishes[1].group", rule: "schema" }]);
    expect(messages(files)).toEqual(["an article sold separately names its group: the list the sheet draws it in"]);
  });

  it("is written one way: true, or left out", () => {
    for (const value of [false, "true", 1]) {
      const files = setIn(withHandle(), PRODUCT, ["finishes", 1, "separate"], value);
      expect(found(files), String(value)).toEqual([{ file: PRODUCT, path: "finishes[1].separate", rule: "schema" }]);
      expect(messages(files)).toEqual(["is true for an article sold separately, or left out"]);
    }
  });

  it("belongs to a product's options alone, never to a collection's colours", () => {
    const files = setIn(contentFiles(), COLLECTION, ["colours", 0, "separate"], true);
    expect(checkContent(files).problems).toEqual([{ file: COLLECTION, path: "colours[0].separate", rule: "schema", message: "unknown key" }]);
  });
});

describe("a group", () => {
  it("is wholly sold separately or wholly the product's own", () => {
    const files = setIn(withHandle(), PRODUCT, ["finishes", 0, "group"], HANDLE);
    expect(found(files)).toEqual([{ file: PRODUCT, path: "finishes[0].group", rule: "rule-3" }]);
    expect(messages(files)).toEqual([
      'the group "[PLACEHOLDER] Λαβή" (el) and "[PLACEHOLDER] Handle" (en) holds articles sold separately (finish-2) and finishes of the product (finish-1): a group is wholly one or the other',
    ]);
  });

  it("is held to it in each language, as the sheet groups options by their group's name in the page's language", () => {
    const greek = setIn(withHandle(), PRODUCT, ["finishes", 0, "group"], { el: HANDLE.el, en: "[PLACEHOLDER] Grip" });
    expect(found(greek)).toEqual([{ file: PRODUCT, path: "finishes[0].group", rule: "rule-3" }]);
    expect(messages(greek)).toEqual([
      'the group "[PLACEHOLDER] Λαβή" (el) holds articles sold separately (finish-2) and finishes of the product (finish-1): a group is wholly one or the other',
    ]);
    const english = setIn(withHandle(), PRODUCT, ["finishes", 0, "group"], { el: "[PLACEHOLDER] Χερούλι", en: HANDLE.en });
    expect(messages(english)).toEqual([
      'the group "[PLACEHOLDER] Handle" (en) holds articles sold separately (finish-2) and finishes of the product (finish-1): a group is wholly one or the other',
    ]);
  });

  it("of the product's own finishes may stand beside a group of articles sold separately", () => {
    const files = setIn(withHandle(), PRODUCT, ["finishes", 0, "group"], { el: "[PLACEHOLDER] Φινιρίσματα", en: "[PLACEHOLDER] Finishes" });
    expect(found(files)).toEqual([]);
  });
});

/** Product A1's options: its own finish-1, which its size is coded for, then the given options. */
function withOptions(...options: readonly object[]): Files {
  return setIn(contentFiles(), PRODUCT, ["finishes"], [{ id: "finish-1", name: "Finish one", swatch: null, status: "unknown" }, ...options]);
}
const article = (id: string, group: { el: string; en: string }) => ({ id, name: id, swatch: null, status: "unknown", group, separate: true });
const NFD = "Λαβή".normalize("NFD");

// The review of 2026-12-05 (L1): the sheet draws a group's name through the page's typesetting (joinUnits) and in its
// legend's capitals, Greek without its accents; two names drawn alike read as one group to a visitor.
describe("a group's name, as the page draws it", () => {
  it.each([
    ["a difference of case", { el: "Λαβή", en: "Handle" }, { el: "λαβή", en: "handle" }],
    ["a trailing space", { el: "Λαβή", en: "Handle" }, { el: "Λαβή ", en: "Handle " }],
    // These two are Greek alone: the English names differ, so that the Greek is what the rule reads.
    ["the NFD form of the same word", { el: "Λαβή", en: "Handle" }, { el: NFD, en: "Grip" }],
    ["a non-breaking space before a unit", { el: "Λαβή 10 mm", en: "Handle 10 mm" }, { el: "Λαβή 10 mm", en: "Handle 10 mm" }],
    ["Greek accents, which the capitals drop", { el: "Λαβή", en: "Handle" }, { el: "Λαβη", en: "Grip" }],
    ["white space run together", { el: "Λαβή μπαταρίας", en: "Mixer handle" }, { el: "Λαβή  μπαταρίας", en: "Mixer\thandle" }],
  ])("refuses finishes and articles under names that differ only by %s", (_, own, other) => {
    const files = withOptions({ id: "finish-2", name: "Finish two", swatch: null, status: "unknown", group: own }, article("handle-1", other));
    expect(found(files)).toEqual([{ file: PRODUCT, path: "finishes[1].group", rule: "rule-3" }]);
    expect(messages(files)[0]).toMatch(/^the group ".+" .*holds articles sold separately \(handle-1\) and finishes of the product \(finish-2\): a group is wholly one or the other$/u);
  });

  it("names both spellings, and says that the page draws them alike", () => {
    const files = withOptions({ id: "finish-2", name: "Finish two", swatch: null, status: "unknown", group: { el: "Λαβή", en: "Handle" } }, article("handle-1", { el: "λαβή", en: "Handle" }));
    expect(messages(files)).toEqual([
      'the group "Λαβή" or "λαβή" (el) and "Handle" (en), which the page draws alike, holds articles sold separately (handle-1) and finishes of the product (finish-2): a group is wholly one or the other',
    ]);
  });

  it("lets names stand apart that the page draws apart", () => {
    const files = withOptions({ id: "finish-2", name: "Finish two", swatch: null, status: "unknown", group: { el: "Λαβή", en: "Handle" } }, article("handle-1", { el: "Λαβές", en: "Handles" }));
    expect(found(files)).toEqual([]);
  });

  it("refuses two groups of articles written two ways that the page draws alike, as two lists of one name", () => {
    const files = withOptions(article("handle-1", { el: "Λαβή", en: "Handle" }), article("handle-2", { el: "λαβή ", en: "Handle" }));
    expect(found(files)).toEqual([{ file: PRODUCT, path: "finishes[2].group", rule: "rule-3" }]);
    expect(messages(files)).toEqual([
      'articles sold separately (handle-1, handle-2) stand under "Λαβή" and "λαβή " (el), names the page draws alike, a list for each: a group\'s name is written one way',
    ]);
  });
});

// The review of 2026-12-05 (L2): the Greek page and the English page draw as many lists of articles.
describe("the articles' groups in both languages", () => {
  it("refuse articles that one language gathers in one group and the other parts in two", () => {
    const greek = withOptions(article("handle-1", { el: "Εξάρτημα", en: "Handle" }), article("rosette-1", { el: "Εξάρτημα", en: "Rosette" }));
    expect(found(greek)).toEqual([{ file: PRODUCT, path: "finishes[1].group", rule: "rule-3" }]);
    expect(messages(greek)).toEqual([
      'articles sold separately (handle-1, rosette-1) stand in one group in Greek ("Εξάρτημα") and in 2 in English ("Handle", "Rosette"): a group is one group in both languages, so that both pages draw as many lists',
    ]);
    const english = withOptions(article("handle-1", { el: "Λαβή", en: "Part" }), article("rosette-1", { el: "Ροζέτα", en: "Part" }));
    expect(messages(english)).toEqual([
      'articles sold separately (handle-1, rosette-1) stand in one group in English ("Part") and in 2 in Greek ("Λαβή", "Ροζέτα"): a group is one group in both languages, so that both pages draw as many lists',
    ]);
  });

  it("let the groups stand that both languages draw alike", () => {
    const files = withOptions(
      article("handle-1", { el: "Λαβή", en: "Handle" }),
      article("rosette-1", { el: "Ροζέτα", en: "Rosette" }),
      article("handle-2", { el: "Λαβή", en: "Handle" }),
    );
    expect(found(files)).toEqual([]);
  });
});

describe("what an article sold separately cannot be given", () => {
  it("a size's code: the sizes table lists the codes of the product's own finishes", () => {
    // finish-1 is the size's coded finish; made an article sold separately, its code no longer names a finish.
    const files = setIn(setIn(contentFiles(), PRODUCT, ["finishes", 0, "group"], HANDLE), PRODUCT, ["finishes", 0, "separate"], true);
    expect(found(files)).toEqual([{ file: PRODUCT, path: "formats[0].codes.finish-1", rule: "rule-3" }]);
    expect(messages(files)).toEqual(['"finish-1" is an article sold separately: a size\'s code names one of the product\'s own finishes']);
  });

  it("a photograph of the product: choosing it leaves the stage as it is", () => {
    const files = setIn(withHandle(), PRODUCT, ["finishes", 1, "image"], 0);
    expect(found(files)).toEqual([{ file: PRODUCT, path: "finishes[1].image", rule: "rule-3" }]);
    expect(messages(files)).toEqual(["an article sold separately names no photograph of the product: choosing it leaves the stage as it is"]);
  });
});

describe("a product all of whose options are sold separately", () => {
  it("is accepted, as a product without finishes is: it has none of its own to choose", () => {
    let files = setIn(withHandle(), PRODUCT, ["finishes", 0, "group"], HANDLE);
    files = setIn(files, PRODUCT, ["finishes", 0, "separate"], true);
    files = setIn(files, PRODUCT, ["formats"], []);
    expect(found(files)).toEqual([]);
  });
});

describe("the agent API", () => {
  it("refuses the same record: a changeset is validated by the site's own checks", () => {
    const published = contentFiles("review");
    // Put in review, as an agent puts a record: the API refuses one with status placeholder.
    const record = (setIn(setIn(withHandle(published), PRODUCT, ["finishes", 0, "group"], HANDLE), PRODUCT, ["status"], "review") as Record<string, unknown>)[PRODUCT];
    const operation: Operation = { kind: "put-content", path: PRODUCT, sha256: "b".repeat(64), bytes: 10, base: "b".repeat(64), at: "2026-12-05T10:00:00.000Z" };
    const problems = validateOverlay({
      published,
      digests: new Map([[PRODUCT, "b".repeat(64)]]),
      publicFiles: memoryPublicFiles({}),
      operations: [operation],
      records: new Map([[PRODUCT, record]]),
      stage: "review",
    });
    expect(problems.map(({ file, path, rule }) => ({ file, path, rule }))).toEqual([{ file: PRODUCT, path: "finishes[0].group", rule: "rule-3" }]);
  });
});
