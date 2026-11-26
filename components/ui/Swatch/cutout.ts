// Whether a swatch's picture is a cut-out on a plain ground: the maker photographed the object (a slab, a finish chip,
// a ceramic ball) on white or on nothing, so the chip may lay it on the page's own ground by a multiply blend, with no
// white box, as the owner asked. A full-bleed material picture is never a cut-out, and keeps its colours: a blend would
// tint a white tile towards the paper. The test reads the picture's pixels once, small: its four corners are white or
// transparent while its centre is not white. A white or chrome object on white fails the second test alone; the
// stylesheet takes it for a cut-out when another chip of its group is one for certain (data-ground beside
// data-cutout). Pure, so the rule is tested apart from the browser.

/** The RGBA bytes of a small square drawing of the picture, row by row, `size` pixels a side. */
export interface PixelSquare {
  readonly data: ArrayLike<number>;
  readonly size: number;
}

/** The plain ground: transparent, or at least this light in every channel, its corners within SPREAD of one another. */
const GROUND_WHITE = 220;
const SPREAD = 20;
const CLEAR = 24;
/** An object stands out from its ground when its centre is this much darker than the corners. */
const CONTRAST = 24;

function pixel(square: PixelSquare, x: number, y: number): readonly [number, number, number, number] {
  const i = (y * square.size + x) * 4;
  return [square.data[i] ?? 0, square.data[i + 1] ?? 0, square.data[i + 2] ?? 0, square.data[i + 3] ?? 0];
}

/** A pixel of the plain ground: transparent, or white in all three channels. */
function isGround([r, g, b, a]: readonly [number, number, number, number]): boolean {
  return a <= CLEAR || (r >= GROUND_WHITE && g >= GROUND_WHITE && b >= GROUND_WHITE);
}

/** The picture's corners are the plain ground: the first sign of a cut-out, alone not enough (a white tile has them too). */
export function hasGroundCorners(square: PixelSquare): boolean {
  return groundLevel(square) !== null;
}

/** The corners' mean lightness when they are one plain ground (255 for a transparent one), else null. */
function groundLevel(square: PixelSquare): number | null {
  const last = square.size - 1;
  // The four extreme pixels only: a ball that fills its frame reaches the pixel next to a corner.
  const corners = [
    [0, 0],
    [last, 0],
    [0, last],
    [last, last],
  ].map(([x, y]) => pixel(square, x as number, y as number));
  // Three corners of the four: an object may reach one corner of its frame (a slab cut to the chip's edge).
  const ground = corners.filter(isGround);
  if (ground.length < 3) return null;
  if (ground.every(([, , , a]) => a <= CLEAR)) return 255;
  const lights = ground.filter(([, , , a]) => a > CLEAR).map(([r, g, b]) => Math.min(r, g, b));
  if (Math.max(...lights) - Math.min(...lights) > SPREAD) return null;
  return lights.reduce((sum, light) => sum + light, 0) / lights.length;
}

/** A cut-out for certain: one plain ground at the corners and an object clearly darker than it at the centre. */
export function isCutout(square: PixelSquare): boolean {
  const ground = groundLevel(square);
  if (ground === null) return false;
  // The centre's mean, a quarter of the side across: a white material reads as light there as at its corners.
  const from = Math.floor(square.size * 0.375);
  const to = Math.ceil(square.size * 0.625);
  let sum = 0;
  let count = 0;
  for (let y = from; y < to; y++) {
    for (let x = from; x < to; x++) {
      const [r, g, b, a] = pixel(square, x, y);
      if (a <= CLEAR) continue;
      sum += Math.min(r, g, b);
      count++;
    }
  }
  return count > 0 && sum / count < ground - CONTRAST;
}
