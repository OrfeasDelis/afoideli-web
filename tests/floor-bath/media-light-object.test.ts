// A contained picture (an isolated product) is multiplied onto the stone frame (the system's .ad-media--contain), which
// lays a packshot on the page's ground with no white box. A large, light object on white (Tubes' WI-FI Thermostat Matt
// WHITE) would take the stone's colour and lose its edge, so it keeps its own white ground (round 17, wave 3): its
// corners are white, the object covers much of the picture, and even its darker tenth stays light.
import { describe, expect, it } from "vitest";
import { isLightObject } from "@/components/ds/Media/light-object";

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
