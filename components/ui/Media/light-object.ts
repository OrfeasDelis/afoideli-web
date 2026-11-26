// Whether a contained picture is a large, light object on a white ground (round 17, wave 3): Tubes' WI-FI Thermostat Matt
// WHITE, photographed white on white. The system multiplies a contained picture onto its stone frame (.ad-media--contain),
// which lays a packshot on the ground with no white box; such an object would take the stone's colour and its faces would
// merge with the frame, so the frame keeps the picture's own white ground (ContainedImage). A tap, however light, is a
// small object; a rendered washbasin's shading reaches well below the threshold; a render on its own grey or a full-bleed
// photograph has no white ground: each keeps the multiply. Pure, so the rule is tested apart from the browser.
import { hasGroundCorners, isCutout, type PixelSquare } from "@/components/ui/Swatch/cutout";

/** A white ground: each of three corners at least this light in every channel, within SPREAD of one another. */
const GROUND_WHITE = 220;
const SPREAD = 20;
const CLEAR = 24;
/** A pixel belongs to the object when it is this much darker than the ground. */
const STEP = 10;
/** The object covers at least this share of the picture… */
const LARGE = 0.4;
/** …and the darker tenth of it is still at least this light. */
const LIGHT = 200;

function lightness(square: PixelSquare, x: number, y: number): number | null {
  const i = (y * square.size + x) * 4;
  const alpha = square.data[i + 3] ?? 0;
  if (alpha <= CLEAR) return null;
  return Math.min(square.data[i] ?? 0, square.data[i + 1] ?? 0, square.data[i + 2] ?? 0);
}

/** The white ground's lightness, from three corners of the four, else null. */
function whiteGround(square: PixelSquare): number | null {
  const last = square.size - 1;
  const corners = [
    [0, 0],
    [last, 0],
    [0, last],
    [last, last],
  ]
    .map(([x, y]) => lightness(square, x as number, y as number))
    .filter((value): value is number => value !== null && value >= GROUND_WHITE);
  if (corners.length < 3 || Math.max(...corners) - Math.min(...corners) > SPREAD) return null;
  return corners.reduce((sum, value) => sum + value, 0) / corners.length;
}

export function isLightObject(square: PixelSquare): boolean {
  const ground = whiteGround(square);
  if (ground === null) return false;
  const object: number[] = [];
  for (let y = 0; y < square.size; y++) {
    for (let x = 0; x < square.size; x++) {
      const value = lightness(square, x, y);
      if (value !== null && value < ground - STEP) object.push(value);
    }
  }
  if (object.length < LARGE * square.size * square.size) return false;
  const sorted = [...object].sort((a, b) => a - b);
  return (sorted[Math.floor(sorted.length * 0.1)] ?? 0) >= LIGHT;
}

/** What a contained picture's frame is marked with: the light-object rule, and the cut-out test's two marks (D-14). */
export interface ContainedMarks {
  /** A large, light object on a white ground (isLightObject). */
  readonly light: boolean;
  /** A cut-out for certain: plain corners and a centre clearly darker than them (isCutout). */
  readonly cutout: boolean;
  /** Plain corners, the cut-out test's first sign (hasGroundCorners). */
  readonly ground: boolean;
}

/**
 * The marks of a contained picture (round 17, wave 5), from a square drawing of the whole picture for the light-object
 * rule (`light`, 48px) and a smaller one for the cut-out test (`cut`, 24px, the size swatch chips are judged at). The
 * stylesheet keeps a light object on its own white ground only when it is no cut-out: a piece clearly darker than its
 * white ground (Faces & Figures' Chalk tiles) keeps its edges on the stone, so it lies there as every other packshot
 * does; and, by the cut-out test's group rule, a picture with plain corners beside a cut-out in the same grid or gallery
 * lies on the stone too, so a set of pictures reads as one.
 */
export function containedMarks(light: PixelSquare, cut: PixelSquare): ContainedMarks {
  return { light: isLightObject(light), cutout: isCutout(cut), ground: hasGroundCorners(cut) };
}
