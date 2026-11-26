// @vitest-environment jsdom
// A wall panel pattern's product page (components/templates/product/model.ts, stageFrame): its one picture is the
// maker's dimensioned drawing, upright or near square, which the editorial 3:2 stage would draw small in a wide frame
// of stone. A family that asks for it (wall panels, stage: "own") shows such a drawing in the square frame, contained
// and whole; a picture wider than the editorial frame, a photograph, or any other family's product keeps the editorial
// frame. Every value is a test value, not a fact of any product.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProductSheet } from "@/components/templates/product";
import { stageFrame, stagePictures } from "@/components/templates/product/model";
import type { ProductView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { photo, product } from "./product-fixtures";

afterEach(cleanup);

const drawing = photo("drawing", { width: 943, height: 1167 });
const PATTERN: ProductView = product({ category: "wall-panels", imageMode: "isolated", gallery: [drawing], media: { card: drawing } });

describe("stageFrame", () => {
  it("frames a wall panel's upright or square drawing in the square frame", () => {
    expect(stageFrame(PATTERN, stagePictures(PATTERN).images)).toBe("1x1");
    const squarish = { ...PATTERN, gallery: [photo("d", { width: 943, height: 835 })] };
    expect(stageFrame(squarish, stagePictures(squarish).images)).toBe("1x1");
  });

  it("keeps the editorial frame for a wide picture, a photograph, several pictures, or another family", () => {
    const wide = { ...PATTERN, gallery: [photo("w", { width: 1600, height: 900 })] };
    expect(stageFrame(wide, stagePictures(wide).images)).toBe("3x2");
    const room = { ...PATTERN, imageMode: "context" as const };
    expect(stageFrame(room, stagePictures(room).images)).toBe("3x2");
    const two = { ...PATTERN, gallery: [drawing, photo("e", { width: 943, height: 1167 })] };
    expect(stageFrame(two, stagePictures(two).images)).toBe("3x2");
    const tile = { ...PATTERN, category: "tiles" };
    expect(stageFrame(tile, stagePictures(tile).images)).toBe("3x2");
  });
});

describe("a wall panel pattern's page", () => {
  it("draws its one drawing contained in the square frame", () => {
    const { container } = renderClient(<ProductSheet product={PATTERN} />);
    const frame = container.querySelector(".fb-product-stage .ad-media") as HTMLElement;
    expect(frame).toHaveClass("ad-media--1x1", "ad-media--contain");
  });

  it("keeps the editorial frame for another family's single picture", () => {
    const { container } = renderClient(<ProductSheet product={{ ...PATTERN, category: "tiles" }} />);
    expect(container.querySelector(".fb-product-stage .ad-media")).toHaveClass("ad-media--3x2");
  });
});
