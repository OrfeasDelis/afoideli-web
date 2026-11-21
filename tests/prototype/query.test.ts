import { describe, expect, test } from "vitest";
import { parseQuery, sameQuery, withQuery } from "@/components/prototype/configurator/query";

describe("configurator query", () => {
  test("reads a query string into a record, with or without the question mark", () => {
    expect(parseQuery("?fn=basin&m=ZOX564")).toEqual({ fn: "basin", m: "ZOX564" });
    expect(parseQuery("fn=basin")).toEqual({ fn: "basin" });
  });

  test("returns an empty record for an empty query", () => {
    expect(parseQuery("")).toEqual({});
  });

  test("keeps the first value of a key given twice", () => {
    expect(parseQuery("?f=x&f=xp21")).toEqual({ f: "x" });
  });

  test("sets, replaces and removes keys while keeping the others", () => {
    expect(withQuery("?fn=basin&f=x&utm=1", { f: "xp21", g: "a", fn: null })).toBe("?f=xp21&utm=1&g=a");
  });

  test("returns an empty string when nothing is left", () => {
    expect(withQuery("?f=x", { f: null })).toBe("");
  });

  test("encodes a value that needs it", () => {
    expect(parseQuery(withQuery("", { m: "a b&c" }))).toEqual({ m: "a b&c" });
  });

  test("compares two queries key by key, in any order (follow-up 3 of the security re-check)", () => {
    expect(sameQuery({ fn: "basin", m: "ZOX564" }, { m: "ZOX564", fn: "basin" })).toBe(true);
    expect(sameQuery({ fn: "basin", m: "ZOX564" }, { fn: "basin" })).toBe(false);
    expect(sameQuery({ fn: "basin" }, { fn: "basin", m: "ZOX564" })).toBe(false);
    expect(sameQuery({ fn: "basin" }, { fn: "bidet" })).toBe(false);
    expect(sameQuery({ toString: "x" }, { constructor: "x" })).toBe(false);
    expect(sameQuery({}, {})).toBe(true);
  });
});
