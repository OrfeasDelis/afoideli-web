// The column span (of six) of the i-th category tile in a list of n, the same rule as the original design package's
// `site.tileSpan` (design-system/floor-bath/source/assets/catalog.js): tiles run in rows of 3 + 2 + 2 tiles per five,
// and the last rows are reshaped so that no row ends short (three left -> 2 each, four left -> 3 each, one left -> the
// whole row).
export type TileSpan = 2 | 3 | 6;

export function tileSpan(i: number, n: number): TileSpan {
  const r = i % 5;
  const remaining = n - (i - r);
  if (remaining === 3) return 2;
  if (remaining === 4) return 3;
  if (remaining === 1) return 6;
  return r < 2 ? 3 : 2;
}
