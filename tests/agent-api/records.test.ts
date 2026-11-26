// lib/agent-api/records.ts: a record is checked with the site's own schema for its place and kept as content/'s files are
// written. A redirect that would leave the site is refused by the redirects schema itself (lib/content/schemas/site.ts),
// not by a second check.
import { describe, expect, it } from "vitest";
import { checkContentPath } from "@/lib/agent-api/paths";
import { checkRecord, parseJson, readRecord, serializeRecord } from "@/lib/agent-api/records";
import { contentFiles } from "../content/fixtures";

function pathOf(path: string) {
  const checked = checkContentPath(path);
  if (!checked.ok) throw new Error(checked.reason);
  return checked.value;
}

const files = contentFiles("review");

describe("checkRecord", () => {
  it("keeps a record that passes its schema, written with two spaces, LF and a final newline", () => {
    const brand = { ...(files["brands/brand-b.json"] as object), status: "review" };
    const result = checkRecord(pathOf("brands/brand-b.json"), brand);
    expect(result.ok).toBe(true);
    if (result.ok) expect(Buffer.from(result.bytes).toString("utf8")).toBe(`${JSON.stringify(brand, null, 2)}\n`);
  });

  it("refuses a record that fails its schema, naming the file and each field", () => {
    const brand = { ...(files["brands/brand-b.json"] as object), slogan: "unknown key", status: "live" };
    const result = checkRecord(pathOf("brands/brand-b.json"), brand);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems).toContainEqual({ file: "brands/brand-b.json", path: "slogan", rule: "schema", message: "unknown key" });
      expect(result.problems.some((problem) => problem.path === "status")).toBe(true);
    }
  });

  // content/ holds no placeholder record (lib/content/integrity/placeholder-records.ts, held by
  // tests/content/seed-fixtures.test.ts), so the API keeps none.
  it("refuses a record whose status is placeholder, saying how to write it instead", () => {
    const brand = { ...(files["brands/brand-b.json"] as object), status: "placeholder" };
    const result = checkRecord(pathOf("brands/brand-b.json"), brand);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems).toEqual([
        { file: "brands/brand-b.json", path: "status", rule: "gate-placeholder", message: expect.stringContaining('status "review"') },
      ]);
    }
    expect(checkRecord(pathOf("brands/brand-b.json"), { ...brand, status: "review" }).ok).toBe(true);
  });

  it("checks a record with the schema of its place: a brand is not a collection", () => {
    expect(checkRecord(pathOf("collections/brand-b.json"), files["brands/brand-b.json"]).ok).toBe(false);
  });

  it.each([
    ["another host", "//evil.example/"],
    ["another host behind a backslash", "/\\evil.example/"],
    ["a space", "/a b"],
    ["a control character", "/a\u0009b"],
    ["an absolute address", "https://evil.example/"],
  ])("refuses a redirect to %s, through the redirects schema", (_label, to) => {
    const result = checkRecord(pathOf("site/redirects.json"), [{ from: "/old", to }]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems[0]).toMatchObject({ file: "site/redirects.json", path: "[0].to", rule: "schema" });
  });

  it("accepts a redirect between two paths of the site", () => {
    expect(checkRecord(pathOf("site/redirects.json"), [{ from: "/old", to: "/collections" }]).ok).toBe(true);
  });
});

describe("parseJson and readRecord", () => {
  it("reads JSON, dropping a byte-order mark as the site's reader does", () => {
    expect(parseJson('\u{feff}{"a":1}')).toEqual({ ok: true, value: { a: 1 } });
    expect(readRecord(serializeRecord({ a: [1, "β"] }))).toEqual({ a: [1, "β"] });
  });

  it("gives the parser's message for text that is not JSON, and null when reading it back", () => {
    const result = parseJson("{ a: 1 }");
    expect(result.ok).toBe(false);
    expect(readRecord(Buffer.from("{ a: 1 }"))).toBeNull();
  });

  it("keeps __proto__ as a plain key, which the strict schemas then refuse", () => {
    const parsed = parseJson('{"__proto__": {"polluted": true}}');
    expect(parsed.ok && Object.hasOwn(parsed.value as object, "__proto__")).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const result = checkRecord(pathOf("brands/brand-b.json"), parsed.ok ? parsed.value : null);
    expect(result.ok).toBe(false);
  });
});
