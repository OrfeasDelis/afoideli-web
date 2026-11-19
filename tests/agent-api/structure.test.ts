// lib/agent-api/structure.ts: a record over the shape limits is refused before its schema sees it, whatever its shape,
// and the walk itself overflows no stack.
import { describe, expect, it } from "vitest";
import { RECORD_LIMITS } from "@/lib/agent-api/limits";
import { structureProblem } from "@/lib/agent-api/structure";

const nested = (depth: number): unknown => {
  let value: unknown = 0;
  for (let i = 1; i < depth; i += 1) value = [value];
  return value;
};

describe("structureProblem", () => {
  it("takes a record at every limit", () => {
    expect(structureProblem({ list: Array.from({ length: RECORD_LIMITS.arrayLength }, () => 0) })).toBeNull();
    expect(structureProblem(Object.fromEntries(Array.from({ length: RECORD_LIMITS.objectKeys }, (_, i) => [`k${i}`, 0])))).toBeNull();
    expect(structureProblem(nested(RECORD_LIMITS.depth))).toBeNull();
  });

  it.each([
    ["a list one item too long", { facts: Array.from({ length: RECORD_LIMITS.arrayLength + 1 }, () => 0) }, /list of more than 2000 items/u],
    ["the reviewer's list of 524,000 numbers", { facts: new Array(524_000).fill(0) }, /list of more than/u],
    ["the reviewer's record of one key holding a long list", { formats: { _: new Array(524_000).fill(0) } }, /list of more than/u],
    ["an object one key too wide", Object.fromEntries(Array.from({ length: RECORD_LIMITS.objectKeys + 1 }, (_, i) => [`k${i}`, 0])), /object of more than 200 keys/u],
    ["one level too deep", nested(RECORD_LIMITS.depth + 1), /deeper than 16 levels/u],
    ["a hundred thousand levels", nested(100_000), /deeper than/u],
    ["too many values in all", { a: Array.from({ length: 20 }, () => Array.from({ length: 1500 }, () => 0)) }, /more than 25000 values/u],
  ])("refuses %s", (_label, value, message) => {
    expect(structureProblem(value)).toMatch(message);
  });
});
