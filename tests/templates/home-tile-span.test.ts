// components/templates/home/tile-span.ts: the category tiles' column spans, the rule of the design's site.tileSpan.
import { describe, expect, it } from "vitest";
import { tileSpan } from "@/components/templates/home/tile-span";

const spans = (n: number): number[] => Array.from({ length: n }, (_, i) => tileSpan(i, n));

describe("tileSpan", () => {
  it("runs a full group of five as 3 + 3 + 2 + 2 + 2", () => {
    expect(spans(10)).toEqual([3, 3, 2, 2, 2, 3, 3, 2, 2, 2]);
  });

  it("reshapes the last three into thirds of the row", () => {
    expect(spans(8)).toEqual([3, 3, 2, 2, 2, 2, 2, 2]);
  });

  it("reshapes the last four into halves of the row", () => {
    expect(spans(9)).toEqual([3, 3, 2, 2, 2, 3, 3, 3, 3]);
  });

  it("gives a lone last tile the whole row", () => {
    expect(spans(6)).toEqual([3, 3, 2, 2, 2, 6]);
  });

  it("fills every row of six in every list length from 1 to 20", () => {
    for (let n = 1; n <= 20; n += 1) {
      const total = spans(n).reduce((sum, span) => sum + span, 0);
      expect(total % 6, `n = ${n}`).toBe(0);
    }
  });
});
