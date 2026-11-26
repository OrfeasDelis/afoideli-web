// components/ui/Swatch/cutout.ts: a swatch picture is a cut-out when its corners are the plain ground (white or
// transparent) and its centre is not white: only then does the chip lay it on the page's ground by a multiply blend. A
// full-bleed material picture, a white one included, is never a cut-out, so its colours are never tinted.
import { describe, expect, it } from "vitest";
import { hasGroundCorners, isCutout } from "@/components/ui/Swatch/cutout";

const SIZE = 24;
type Paint = (x: number, y: number) => readonly [number, number, number, number];

function square(paint: Paint): { data: Uint8ClampedArray; size: number } {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) data.set(paint(x, y), (y * SIZE + x) * 4);
  return { data, size: SIZE };
}

const inMiddle = (x: number, y: number): boolean => x > 4 && x < 19 && y > 4 && y < 19;

describe("isCutout", () => {
  it("takes a slab photographed on white for a cut-out", () => {
    expect(isCutout(square((x, y) => (inMiddle(x, y) ? [196, 160, 120, 255] : [255, 255, 255, 255])))).toBe(true);
  });

  it("takes an object on a transparent ground for a cut-out", () => {
    expect(isCutout(square((x, y) => (inMiddle(x, y) ? [40, 40, 40, 255] : [0, 0, 0, 0])))).toBe(true);
  });

  it("never takes a full-bleed material picture for one, white or dark", () => {
    expect(isCutout(square(() => [250, 249, 246, 255]))).toBe(false);
    expect(isCutout(square((x) => [120 + x, 110, 100, 255]))).toBe(false);
  });

  it("never takes a white object on white for one, whose box would show no difference", () => {
    expect(isCutout(square(() => [255, 255, 255, 255]))).toBe(false);
  });

  it("takes an object on an off-white ground for a cut-out, and a light grey material for none", () => {
    expect(isCutout(square((x, y) => (inMiddle(x, y) ? [150, 170, 190, 255] : [232, 232, 230, 255])))).toBe(true);
    expect(isCutout(square((x, y) => [235 - ((x + y) % 2) * 20, 232, 230, 255]))).toBe(false);
  });

  it("takes an object that reaches one corner of its frame for a cut-out, and one that reaches two for none", () => {
    const corner = (x: number, y: number): boolean => x > 18 && y > 18;
    expect(isCutout(square((x, y) => (corner(x, y) || inMiddle(x, y) ? [90, 80, 70, 255] : [255, 255, 255, 255])))).toBe(true);
    const two = (x: number, y: number): boolean => y > 18;
    expect(isCutout(square((x, y) => (two(x, y) || inMiddle(x, y) ? [90, 80, 70, 255] : [255, 255, 255, 255])))).toBe(false);
  });

  it("marks a white object on white as having the ground at its corners, for its group to decide", () => {
    const white = square(() => [255, 255, 255, 255]);
    expect(hasGroundCorners(white)).toBe(true);
    expect(isCutout(white)).toBe(false);
    expect(hasGroundCorners(square(() => [250, 249, 246, 255]))).toBe(true);
    expect(hasGroundCorners(square(() => [200, 190, 180, 255]))).toBe(false);
  });
});
