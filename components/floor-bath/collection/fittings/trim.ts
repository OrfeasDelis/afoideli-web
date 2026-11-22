// Whether a contained render may stand trimmed of its own ground in a wider frame (round 17, wave 5; bathroom furniture:
// Inda's washbasin tops, rendered far wider than tall in the middle of a large plain ground, so that contained in the model
// card's square they sit small). Drawn covering the frame, the picture loses a band on two of its sides; it may be when
// those bands, and a margin inside the frame as wide as the system's inset (8% of the frame's width, on every side, as the
// system pads a contained picture), are all the picture's plain ground: the product then stays whole and clear of the
// frame's edges, and only ground is trimmed. Any other picture stays contained (CLAUDE.md: never crop the product). The
// picture may then be drawn larger still, about its centre, as long as what it loses is still its ground (trimZoom), at
// most 1.6 times the size the frame alone draws it: a top a third of its render's width wide then stands well over half
// the frame's width, clear of the save toggle over its corner. The test reads the picture's pixels once, small, as the cut-out and light-object tests do. Pure, so the rule
// is tested apart from the browser.
import type { PixelSquare } from "@/components/ds/Swatch/cutout";

/** The system's inset of a contained picture: 8% of the frame's width on every side (bundle.css .ad-media--contain). */
export const TRIM_INSET = 0.08;
/**
 * At most 1.6 times the size the frame alone draws the picture: the product then stays clear of the save toggle over the
 * frame's corner (at 2, ALICUDI's top reached under it), and the file stays sharp at the cell's doubled slot.
 */
export const TRIM_ZOOM = 1.6;
/** The zoom is found to this step. */
const ZOOM_STEP = 0.05;
/** The corners agree within this, in every channel, to be one plain ground. */
const SPREAD = 20;
/** A pixel is the ground when no channel is further than this from the ground's. */
const TOLERANCE = 14;
/** A transparent pixel is the ground. */
const CLEAR = 24;

type Rgb = readonly [number, number, number];

function pixel(square: PixelSquare, x: number, y: number): readonly [number, number, number, number] {
  const i = (y * square.size + x) * 4;
  return [square.data[i] ?? 0, square.data[i + 1] ?? 0, square.data[i + 2] ?? 0, square.data[i + 3] ?? 0];
}

/** The four corners' colour when they are one plain ground, else null. */
function groundOf(square: PixelSquare): Rgb | null {
  const last = square.size - 1;
  const corners = [pixel(square, 0, 0), pixel(square, last, 0), pixel(square, 0, last), pixel(square, last, last)];
  if (corners.some(([, , , a]) => a <= CLEAR)) return null;
  for (let channel = 0; channel < 3; channel++) {
    const values = corners.map((corner) => corner[channel] ?? 0);
    if (Math.max(...values) - Math.min(...values) > SPREAD) return null;
  }
  const mean = (channel: number): number => corners.reduce((sum, corner) => sum + (corner[channel] ?? 0), 0) / corners.length;
  return [mean(0), mean(1), mean(2)];
}

/**
 * Whether the picture stands on one plain ground, its four corners alike and opaque: a render or a drawing, which a frame
 * that covers may crop only where trims allows, and that is otherwise contained; a photograph has no such ground.
 */
export function onPlainGround(square: PixelSquare): boolean {
  return groundOf(square) !== null;
}

const isGround = (square: PixelSquare, ground: Rgb, x: number, y: number): boolean => {
  const [r, g, b] = pixel(square, x, y);
  return Math.abs(r - ground[0]) <= TOLERANCE && Math.abs(g - ground[1]) <= TOLERANCE && Math.abs(b - ground[2]) <= TOLERANCE;
};

/** The part of the picture, in fractions of its width and height, that stays clear of ground once it covers the frame. */
export interface TrimWindow {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * Where the product must lie for the picture to cover a frame `ratio` wide to 1 tall: inside the part the frame shows,
 * less the inset on every side. The inset is a share of the frame's width, as CSS reads a padding's percentage, so on a
 * frame wider than tall it is a larger share of the height.
 */
export function trimWindow(picture: { readonly width: number; readonly height: number }, ratio: number, zoom = 1): TrimWindow {
  const own = picture.width / picture.height;
  // The part of the picture the frame shows: its whole width and a middle band of its height, or the reverse; drawn
  // `zoom` times larger about its centre, a part `zoom` times smaller.
  const shownWidth = (own > ratio ? ratio / own : 1) / zoom;
  const shownHeight = (own > ratio ? 1 : own / ratio) / zoom;
  const insetX = TRIM_INSET * shownWidth;
  const insetY = TRIM_INSET * ratio * shownHeight;
  const left = (1 - shownWidth) / 2 + insetX;
  const top = (1 - shownHeight) / 2 + insetY;
  return { left, top, right: 1 - left, bottom: 1 - top };
}

/**
 * True when every pixel of the picture outside the window is its plain ground: one ground at the four corners, opaque, and
 * nothing else in the bands the frame trims or in its inset. Then the picture may cover the frame.
 */
export function trims(square: PixelSquare, picture: { readonly width: number; readonly height: number }, ratio: number, zoom = 1): boolean {
  if (picture.width <= 0 || picture.height <= 0 || ratio <= 0 || zoom < 1) return false;
  const ground = groundOf(square);
  if (ground === null) return false;
  const window = trimWindow(picture, ratio, zoom);
  const last = square.size - 1;
  for (let y = 0; y < square.size; y++) {
    for (let x = 0; x < square.size; x++) {
      // The pixel's own extent, in fractions: inside the window only when wholly inside it.
      const inside = x / square.size >= window.left && (x + 1) / square.size <= window.right && y / square.size >= window.top && (y + 1) / square.size <= window.bottom;
      if (!inside && !isGround(square, ground, Math.min(x, last), Math.min(y, last))) return false;
    }
  }
  return true;
}

/**
 * How much larger than the frame alone draws it the picture may be drawn, about its centre: the largest zoom, from 1 to
 * TRIM_ZOOM in steps of ZOOM_STEP, at which only its ground is trimmed and its inset kept (trims); null when the frame may
 * not trim it at all, and it stays contained.
 */
export function trimZoom(square: PixelSquare, picture: { readonly width: number; readonly height: number }, ratio: number): number | null {
  if (!trims(square, picture, ratio)) return null;
  const steps = Math.round((TRIM_ZOOM - 1) / ZOOM_STEP);
  let best = 1;
  for (let step = 1; step <= steps; step++) {
    const zoom = 1 + step * ZOOM_STEP;
    // The bands grow with the zoom, so the first zoom that trims more than ground ends the search.
    if (!trims(square, picture, ratio, zoom)) break;
    best = zoom;
  }
  return Math.round(best * 100) / 100;
}
