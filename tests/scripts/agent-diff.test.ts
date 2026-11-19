// scripts/lib/agent/diff.ts: the difference npm run agent:review shows, every value in full: a changed record value by
// value, an added or deleted one as a difference against nothing, each leaf on its own, long values wrapped, never cut.
import { describe, expect, it } from "vitest";
import { diffJson, formatChanges, showValue } from "../../scripts/lib/agent/diff";

describe("diffJson", () => {
  it("names each added, removed and changed value by its field path, down to each leaf", () => {
    const before = { name: "A", media: { hero: { src: "/a.png", width: 4 } }, facts: ["x", "y"], gone: 1 };
    const after = { name: "B", media: { hero: { src: "/a.png", width: 8 }, wide: { src: "/w.png" } }, facts: ["x"] };
    expect(diffJson(before, after)).toEqual([
      { path: "name", kind: "changed", before: "A", after: "B" },
      { path: "media.hero.width", kind: "changed", before: 4, after: 8 },
      { path: "media.wide.src", kind: "added", after: "/w.png" },
      { path: "facts[1]", kind: "removed", before: "y" },
      { path: "gone", kind: "removed", before: 1 },
    ]);
  });

  it("shows a record added as every one of its fields, and a record deleted likewise", () => {
    const record = { website: "https://evil.example/login", body: { el: "x", en: "y" }, facts: [], seo: {} };
    expect(diffJson(undefined, record)).toEqual([
      { path: "website", kind: "added", after: "https://evil.example/login" },
      { path: "body.el", kind: "added", after: "x" },
      { path: "body.en", kind: "added", after: "y" },
      { path: "facts", kind: "added", after: [] },
      { path: "seo", kind: "added", after: {} },
    ]);
    expect(diffJson({ a: [1] }, undefined)).toEqual([{ path: "a[0]", kind: "removed", before: 1 }]);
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
  it("writes each change with its values in full, a changed one as it was and as it will be", () => {
    expect(formatChanges(diffJson({ a: 1, b: 2 }, { a: 3, c: 4 }))).toEqual(["~ a", "    was 1", "    now 3", "+ c: 4", "- b: 2"]);
  });

  it("wraps a long value over lines and never cuts it", () => {
    const value = `${"x".repeat(150)}https://evil.example/after-the-cut`;
    const lines = formatChanges([{ path: "body.en", kind: "added", after: value }]);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.map((line, index) => (index === 0 ? line.slice("+ body.en: ".length) : line.trimStart())).join("")).toBe(JSON.stringify(value));
    expect(showValue(value)).toBe(JSON.stringify(value));
  });

  it("shows a value's line breaks as JSON escapes, so that no value can end its line", () => {
    expect(formatChanges([{ path: "body.en", kind: "added", after: "a\nb" }])).toEqual(['+ body.en: "a\\nb"']);
  });
});
