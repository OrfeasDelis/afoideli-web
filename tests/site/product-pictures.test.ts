// components/site/product-pictures.ts: what a product's view hands the gallery and the finish group. A photograph the
// record declares without a file has no frame in the gallery, so the positions that finishes name are moved up to match;
// a finish whose photograph is missing then shows none. Swatches are the manufacturer's images or nothing: the content
// rules forbid painting a flat colour in place of a maker's material image.
import { describe, expect, it } from "vitest";
import { productPictures, SWATCH_PIXELS } from "@/components/site/product-pictures";
import type { ImageView, OptionView } from "@/lib/content";

const photo = (name: string, extra: Partial<ImageView> = {}): ImageView => ({
  src: `/media/${name}.webp`,
  width: 1200,
  height: 1200,
  alt: `Alt ${name}`,
  ...extra,
});
const finish = (id: string, extra: Partial<OptionView> = {}): OptionView => ({ id, name: `Finish ${id}`, swatch: null, status: "documented", ...extra });

describe("productPictures: the gallery's images", () => {
  it("keeps the order and gives each image to the gallery as the gallery takes it", () => {
    const { images } = productPictures([photo("a", { position: "50% 40%" }), photo("b")], []);
    expect(images).toEqual([
      { image: { src: "/media/a.webp", width: 1200, height: 1200, alt: "Alt a", position: "50% 40%" } },
      { image: { src: "/media/b.webp", width: 1200, height: 1200, alt: "Alt b" } },
    ]);
  });

  it("carries a photograph's «Στη φωτογραφία» rows, with a link only where the row has one", () => {
    const shown = [
      { role: "washbasin", product: "Itaca", size: "65.5", href: "/products/itaca" },
      { role: "wall", product: "Tile", size: null },
    ];
    const { images } = productPictures([photo("a", { shown })], []);
    expect(images[0]?.shown).toEqual([
      { role: "washbasin", product: "Itaca", size: "65.5", href: "/products/itaca" },
      { role: "wall", product: "Tile", size: null },
    ]);
  });

  it("drops a photograph the record declares without a file", () => {
    expect(productPictures([null, photo("b"), null], []).images.map((entry) => entry.image.src)).toEqual(["/media/b.webp"]);
    expect(productPictures([null, null], []).images).toEqual([]);
    expect(productPictures([], []).images).toEqual([]);
  });
});

describe("productPictures: the finishes a finish group and a gallery share", () => {
  it("carries each finish's id, name, status and photograph position", () => {
    const { finishes } = productPictures([photo("a"), photo("b")], [finish("x", { image: 1 }), finish("y", { status: "unavailable" })]);
    expect(finishes).toEqual([
      { id: "x", name: "Finish x", status: "documented", image: 1 },
      { id: "y", name: "Finish y", status: "unavailable" },
    ]);
  });

  it("moves a finish's position up when a photograph before it has no file", () => {
    const { finishes } = productPictures([null, photo("b"), null, photo("d")], [finish("x", { image: 1 }), finish("y", { image: 3 })]);
    expect(finishes.map(({ id, image }) => [id, image])).toEqual([
      ["x", 0],
      ["y", 1],
    ]);
  });

  it("gives a finish no photograph when its own photograph has no file", () => {
    const { finishes } = productPictures([photo("a"), null], [finish("x", { image: 1 })]);
    expect(finishes[0]).not.toHaveProperty("image");
  });
});

describe("productPictures: the swatches", () => {
  it("makes the swatch group's options: the manufacturer's image at a nominal size, or none", () => {
    const { swatches } = productPictures([], [finish("x", { swatch: "/media/swatch.webp", note: "ZOX564.X" }), finish("y", { status: "unknown" })]);
    expect(swatches).toEqual([
      { value: "x", name: "Finish x", swatch: { src: "/media/swatch.webp", width: SWATCH_PIXELS, height: SWATCH_PIXELS, alt: "" }, status: "documented", note: "ZOX564.X" },
      { value: "y", name: "Finish y", swatch: null, status: "unknown" },
    ]);
  });
});
