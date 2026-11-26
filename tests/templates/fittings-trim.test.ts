// components/templates/collection/fittings/trim.ts: whether a contained render may stand trimmed of its own ground in
// the editorial frame (bathroom furniture's washbasin tops, far wider than tall in the middle of a large white ground).
// Only when the bands the frame trims, and the inset of a contained picture inside it (8% of the frame's width), are
// the picture's plain ground; any other picture stays contained, since the product is never cropped. Synthetic
// pictures only.
import { describe, expect, it } from "vitest";
import { onPlainGround, TRIM_INSET, TRIM_ZOOM, trims, trimWindow, trimZoom } from "@/components/templates/collection/fittings/trim";

const SIZE = 50;
const WHITE = [255, 255, 255] as const;
const GREY = [128, 124, 118] as const;

interface Box {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** A square drawing of a picture: its ground, and a product filling the box (fractions of the picture's width and height). */
function drawing(box: Box | null, ground: readonly number[] = WHITE, alpha = 255): { readonly data: Uint8ClampedArray; readonly size: number } {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const cx = (x + 0.5) / SIZE;
      const cy = (y + 0.5) / SIZE;
      const product = box !== null && cx >= box.x0 && cx <= box.x1 && cy >= box.y0 && cy <= box.y1;
      const colour = product ? GREY : ground;
      data.set([colour[0] ?? 0, colour[1] ?? 0, colour[2] ?? 0, alpha], (y * SIZE + x) * 4);
    }
  }
  return { data, size: SIZE };
}

/** Inda's washbasin renders: 1600×1428 and 1600×900. */
const SQUARISH = { width: 1600, height: 1428 };
const WIDE = { width: 1600, height: 900 };
const EDITORIAL = 3 / 2;

describe("trimWindow", () => {
  it("keeps, for a picture taller than the frame, its whole width less the inset and a middle band of its height less the inset", () => {
    const window = trimWindow(SQUARISH, EDITORIAL);
    const shown = 1600 / 1428 / EDITORIAL;
    expect(window.left).toBeCloseTo(TRIM_INSET, 6);
    expect(window.right).toBeCloseTo(1 - TRIM_INSET, 6);
    expect(window.top).toBeCloseTo((1 - shown) / 2 + TRIM_INSET * EDITORIAL * shown, 6);
    expect(window.bottom).toBeCloseTo(1 - window.top, 6);
  });

  it("keeps, for a picture wider than the frame, its whole height less the inset and a middle band of its width", () => {
    const window = trimWindow(WIDE, EDITORIAL);
    const shown = EDITORIAL / (1600 / 900);
    expect(window.left).toBeCloseTo((1 - shown) / 2 + TRIM_INSET * shown, 6);
    expect(window.top).toBeCloseTo(TRIM_INSET * EDITORIAL, 6);
  });

  it("is the inset alone for a picture of the frame's own shape", () => {
    const window = trimWindow({ width: 1500, height: 1000 }, EDITORIAL);
    expect(window.left).toBeCloseTo(TRIM_INSET, 6);
    expect(window.top).toBeCloseTo(TRIM_INSET * EDITORIAL, 6);
  });
});

describe("trims", () => {
  it("trims a product in the middle of a large plain ground, as Inda renders its washbasin tops", () => {
    expect(trims(drawing({ x0: 0.3, y0: 0.36, x1: 0.7, y1: 0.64 }), SQUARISH, EDITORIAL)).toBe(true);
    expect(trims(drawing({ x0: 0.11, y0: 0.38, x1: 0.89, y1: 0.62 }), SQUARISH, EDITORIAL)).toBe(true);
    expect(trims(drawing({ x0: 0.26, y0: 0.41, x1: 0.74, y1: 0.69 }), WIDE, EDITORIAL)).toBe(true);
  });

  it("trims on a plain ground of another tone, the corners agreeing", () => {
    expect(trims(drawing({ x0: 0.3, y0: 0.36, x1: 0.7, y1: 0.64 }, [236, 232, 226]), SQUARISH, EDITORIAL)).toBe(true);
  });

  it("keeps contained a product that reaches into a band the frame would trim", () => {
    expect(trims(drawing({ x0: 0.3, y0: 0.08, x1: 0.7, y1: 0.64 }), SQUARISH, EDITORIAL)).toBe(false);
    expect(trims(drawing({ x0: 0.04, y0: 0.4, x1: 0.7, y1: 0.6 }), WIDE, EDITORIAL)).toBe(false);
  });

  it("keeps contained a product that would come closer to the frame's edge than the original design package's inset", () => {
    expect(trims(drawing({ x0: 0.05, y0: 0.4, x1: 0.7, y1: 0.6 }), SQUARISH, EDITORIAL)).toBe(false);
    expect(trims(drawing({ x0: 0.12, y0: 0.4, x1: 0.88, y1: 0.6 }), WIDE, EDITORIAL)).toBe(false);
  });

  it("keeps contained a picture with no plain ground at its corners, a transparent one, or an empty size", () => {
    const photograph = drawing({ x0: 0, y0: 0, x1: 1, y1: 0.5 });
    expect(trims(photograph, SQUARISH, EDITORIAL)).toBe(false);
    expect(trims(drawing({ x0: 0.3, y0: 0.4, x1: 0.7, y1: 0.6 }, WHITE, 0), SQUARISH, EDITORIAL)).toBe(false);
    expect(trims(drawing({ x0: 0.3, y0: 0.4, x1: 0.7, y1: 0.6 }), { width: 0, height: 900 }, EDITORIAL)).toBe(false);
  });

  it("trims a plain picture with nothing on it, since nothing of a product is lost", () => {
    expect(trims(drawing(null), SQUARISH, EDITORIAL)).toBe(true);
  });
});

describe("trimZoom", () => {
  it("draws a small product as large as its limit, about the picture's centre", () => {
    // ALICUDI's render: a top 40% of the width wide in the middle of its ground.
    const zoom = trimZoom(drawing({ x0: 0.3, y0: 0.36, x1: 0.7, y1: 0.64 }), SQUARISH, EDITORIAL);
    expect(zoom).toBe(TRIM_ZOOM);
    expect(trims(drawing({ x0: 0.3, y0: 0.36, x1: 0.7, y1: 0.64 }), SQUARISH, EDITORIAL, TRIM_ZOOM)).toBe(true);
  });

  it("draws a product as large as the bands and the inset allow, short of its limit", () => {
    // RAFFAELLO's render: a top half the width wide, a little below the middle of a wide picture.
    const zoom = trimZoom(drawing({ x0: 0.25, y0: 0.41, x1: 0.75, y1: 0.69 }), WIDE, EDITORIAL) ?? 0;
    expect(zoom).toBeGreaterThan(1.3);
    expect(zoom).toBeLessThan(TRIM_ZOOM);
    expect(trims(drawing({ x0: 0.25, y0: 0.41, x1: 0.75, y1: 0.69 }), WIDE, EDITORIAL, zoom + 0.05)).toBe(false);
  });

  it("hardly enlarges a product that already spans the frame less its inset", () => {
    expect(trimZoom(drawing({ x0: 0.11, y0: 0.38, x1: 0.89, y1: 0.62 }), SQUARISH, EDITORIAL) ?? 0).toBeLessThan(1.1);
  });

  it("never enlarges past its limit, even a product far smaller than its frame", () => {
    expect(trimZoom(drawing({ x0: 0.48, y0: 0.48, x1: 0.52, y1: 0.52 }), SQUARISH, EDITORIAL)).toBe(TRIM_ZOOM);
  });

  it("is null for a picture that the frame may not trim at all", () => {
    expect(trimZoom(drawing({ x0: 0.3, y0: 0.08, x1: 0.7, y1: 0.64 }), SQUARISH, EDITORIAL)).toBeNull();
    expect(trimZoom(drawing({ x0: 0, y0: 0, x1: 1, y1: 0.5 }), SQUARISH, EDITORIAL)).toBeNull();
  });

  it("keeps the window and its inset inside the picture at every zoom", () => {
    const window = trimWindow(SQUARISH, EDITORIAL, 2);
    const plain = trimWindow(SQUARISH, EDITORIAL);
    expect(window.right - window.left).toBeCloseTo((plain.right - plain.left) / 2, 6);
    expect(window.bottom - window.top).toBeCloseTo((plain.bottom - plain.top) / 2, 6);
    expect((window.left + window.right) / 2).toBeCloseTo(0.5, 6);
  });
});

describe("onPlainGround", () => {
  it("knows a drawing or a render on a plain ground, which a covering frame must not crop, from a photograph", () => {
    // A model's dimensioned drawing (Zebis Smile): lines on white, its figures reaching the bands a covering frame trims.
    expect(onPlainGround(drawing({ x0: 0.2, y0: 0.15, x1: 0.8, y1: 0.92 }))).toBe(true);
    expect(trims(drawing({ x0: 0.2, y0: 0.15, x1: 0.8, y1: 0.92 }), { width: 1600, height: 1418 }, EDITORIAL)).toBe(false);
    expect(onPlainGround(drawing({ x0: 0, y0: 0, x1: 1, y1: 0.5 }))).toBe(false);
    expect(onPlainGround(drawing({ x0: 0.3, y0: 0.4, x1: 0.7, y1: 0.6 }, WHITE, 0))).toBe(false);
  });
});
