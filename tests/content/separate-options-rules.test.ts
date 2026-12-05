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
