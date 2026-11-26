// Pixel sizes the collector did not record (scripts/lib/digest/measure.ts): the shell measures each file and the digest
// reads the measured size; a size the collector recorded is kept, and checked against the file when the picture is
// written.
import { describe, expect, it } from "vitest";
import { unmeasured, withPixelSizes } from "../../../scripts/lib/digest/measure.ts";

const collected = {
  collection: {
    images: [
      { file: "images/a.jpg", width: null, height: null },
      { file: "images/b.jpg", width: 800, height: 600 },
    ],
  },
  products: [{ images: [{ file: "images/p.jpg", width: null, height: null }] }],
};

describe("pixel sizes measured from the files", () => {
  it("lists the files whose size the collector did not record, each once", () => {
    expect(unmeasured(collected)).toEqual(["images/a.jpg", "images/p.jpg"]);
  });

  it("fills only the missing sizes, from the measurements, and leaves the collected value untouched", () => {
    const sizes = { "images/a.jpg": { width: 4096, height: 2731 }, "images/p.jpg": { width: 1000, height: 1000 } };
    const filled = withPixelSizes(collected, sizes);

    expect(filled.collection.images).toEqual([
      { file: "images/a.jpg", width: 4096, height: 2731 },
      { file: "images/b.jpg", width: 800, height: 600 },
    ]);
    expect(filled.products[0]?.images[0]).toEqual({ file: "images/p.jpg", width: 1000, height: 1000 });
    expect(collected.collection.images[0]?.width).toBeNull();
  });

  it("leaves a size missing when the file was not measured", () => {
    expect(withPixelSizes(collected, {}).collection.images[0]).toEqual({ file: "images/a.jpg", width: null, height: null });
  });
});
