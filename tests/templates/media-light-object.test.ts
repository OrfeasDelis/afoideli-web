// components/ui/Media/light-object.ts: a contained picture (an isolated product) is multiplied onto the stone frame
// (.ad-media--contain), which lays a packshot on the page's ground with no white box. A large, light object on white
// (Tubes' WI-FI Thermostat Matt WHITE) would take the stone's colour and lose its edge, so it keeps its own white
// ground: its corners are white, the object covers much of the picture, and even its darker tenth stays light.
import { describe, expect, it } from "vitest";
import { containedMarks, isLightObject } from "@/components/ui/Media/light-object";

const SIZE = 48;
type Paint = (x: number, y: number) => readonly [number, number, number, number];

function square(paint: Paint): { data: Uint8ClampedArray; size: number } {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) data.set(paint(x, y), (y * SIZE + x) * 4);
  return { data, size: SIZE };
}

const WHITE = [255, 255, 255, 255] as const;
/** A box from `from` to `to` on both axes. */
const within = (x: number, y: number, from: number, to: number): boolean => x >= from && x < to && y >= from && y < to;

describe("isLightObject", () => {
  it("takes a large white object on white, its faces a few levels darker than the ground, for one", () => {
    expect(isLightObject(square((x, y) => (within(x, y, 6, 42) ? [238 - (x % 3) * 8, 238 - (x % 3) * 8, 236, 255] : WHITE)))).toBe(true);
  });

  it("never takes a tap for one: a small object, however light", () => {
    expect(isLightObject(square((x, y) => (within(x, y, 20, 28) ? [236, 236, 236, 255] : WHITE)))).toBe(false);
  });

  it("never takes a dark or a shaded object for one", () => {
    expect(isLightObject(square((x, y) => (within(x, y, 6, 42) ? [60, 60, 60, 255] : WHITE)))).toBe(false);
    // A rendered washbasin: light faces, but its shading reaches well below 200.
    expect(isLightObject(square((x, y) => (within(x, y, 6, 42) ? [150 + ((x + y) % 4) * 25, 150 + ((x + y) % 4) * 25, 150 + ((x + y) % 4) * 25, 255] : WHITE)))).toBe(false);
  });

  it("never takes a picture without a white ground for one: a render on its own grey, a full-bleed photograph", () => {
    expect(isLightObject(square((x, y) => (within(x, y, 6, 42) ? [240, 240, 240, 255] : [200, 200, 200, 255])))).toBe(false);
    expect(isLightObject(square((x) => [120 + x, 110, 100, 255]))).toBe(false);
  });

  it("never takes a blank picture for one", () => {
    expect(isLightObject(square(() => WHITE))).toBe(false);
  });
});

// Eight Chalk pieces of Faces & Figures, photographed on white: four judged light objects and kept on their own white
// ground, four multiplied onto the stone. The two rules, the light object's and the cut-out's, decide them as one set.
// A light object keeps its white ground because the stone would swallow it; a cut-out for certain (plain corners, a
// centre clearly darker than them) keeps its edges on the stone, so it lies there as every other packshot does. The
// frame carries all three marks, so the stylesheet can also apply the cut-out test's group rule (data-ground beside
// data-cutout).
describe("containedMarks", () => {
  const SMALL = 24;
  const shrink = (big: { data: Uint8ClampedArray; size: number }): { data: Uint8ClampedArray; size: number } => {
    const data = new Uint8ClampedArray(SMALL * SMALL * 4);
    const step = big.size / SMALL;
    for (let y = 0; y < SMALL; y++) for (let x = 0; x < SMALL; x++) data.set(big.data.subarray(((y * step) * big.size + x * step) * 4, ((y * step) * big.size + x * step) * 4 + 4), (y * SMALL + x) * 4);
    return { data, size: SMALL };
  };
  const marks = (picture: { data: Uint8ClampedArray; size: number }) => containedMarks(picture, shrink(picture));

  it("keeps a white object on white on its own ground: light, and no cut-out", () => {
    const thermostat = square((x, y) => (within(x, y, 6, 42) ? [238 - (x % 3) * 4, 238 - (x % 3) * 4, 236, 255] : WHITE));
    expect(marks(thermostat)).toEqual({ light: true, cutout: false, ground: true });
  });

  it("lays a light piece clearly darker than its white ground on the stone: a cut-out for certain", () => {
    const chalkTile = square((x, y) => (within(x, y, 6, 42) ? [226 - (y % 3) * 6, 222 - (y % 3) * 6, 214, 255] : WHITE));
    expect(marks(chalkTile)).toEqual({ light: true, cutout: true, ground: true });
  });

  it("marks a dark packshot on white a cut-out and no light object, and a full-bleed picture neither", () => {
    expect(marks(square((x, y) => (within(x, y, 16, 32) ? [70, 70, 70, 255] : WHITE)))).toEqual({ light: false, cutout: true, ground: true });
    expect(marks(square((x) => [120 + x, 110, 100, 255]))).toEqual({ light: false, cutout: false, ground: false });
  });
});
