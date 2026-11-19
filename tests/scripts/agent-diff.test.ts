// scripts/lib/agent/diff.ts: the readable difference npm run agent:review shows for a changed record.
import { describe, expect, it } from "vitest";
import { diffJson, formatChanges, showValue } from "../../scripts/lib/agent/diff";

describe("diffJson", () => {
  it("names each added, removed and changed value by its field path", () => {
    const before = { name: "A", media: { hero: { src: "/a.png", width: 4 } }, facts: ["x", "y"], gone: 1 };
    const after = { name: "B", media: { hero: { src: "/a.png", width: 8 }, wide: { src: "/w.png" } }, facts: ["x"] };
    expect(diffJson(before, after)).toEqual([
      { path: "name", kind: "changed", before: "A", after: "B" },
      { path: "media.hero.width", kind: "changed", before: 4, after: 8 },
      { path: "media.wide", kind: "added", after: { src: "/w.png" } },
      { path: "facts[1]", kind: "removed", before: "y" },
      { path: "gone", kind: "removed", before: 1 },
    ]);
  });

  it("finds nothing between equal records", () => {
    expect(diffJson({ a: [1, { b: null }] }, { a: [1, { b: null }] })).toEqual([]);
  });

  it("reads keys every object has, such as constructor, as plain keys", () => {
    expect(diffJson({ constructor: 1 }, {})).toEqual([{ path: "constructor", kind: "removed", before: 1 }]);
    expect(diffJson({}, { toString: "x" })).toEqual([{ path: "toString", kind: "added", after: "x" }]);
  });

  it("names a record replaced by something that is not one", () => {
    expect(diffJson({ a: 1 }, [1])).toEqual([{ path: "(the whole record)", kind: "changed", before: { a: 1 }, after: [1] }]);
  });
});

describe("formatChanges", () => {
  it("writes one line per change", () => {
    expect(formatChanges(diffJson({ a: 1, b: 2 }, { a: 3, c: 4 }))).toEqual(["~ a: 1 -> 3", "+ c: 4", "- b: 2"]);
  });

  it("cuts a long value", () => {
    expect(showValue("x".repeat(500))).toHaveLength(120);
  });
});
