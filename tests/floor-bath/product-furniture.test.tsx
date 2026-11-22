// @vitest-environment jsdom
// Round 17, wave 5 (a draft awaiting the owner): a bathroom furniture piece's page (Family.finishPhotos "sample"). Inda
// photographs each washbasin's finishes as square samples of the material, which its record ties to its finishes as
// gallery pictures with no swatch of their own: the page opens on the washbasin with no finish chosen yet (its first
// photograph may show another finish than the first), each finish's chip shows its sample, and choosing a finish still
// shows its sample on the stage. A family whose finish photographs show
// the product in that finish (taps) opens on the first finish's photograph, as before. Test values only.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductSheet } from "@/components/floor-bath/product";
import { probesStage, sampledFinishes, stageOpening } from "@/components/floor-bath/product/model";
import { initialLink } from "@/components/site/finish-link";
import type { ProductView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { option, photo, product } from "./product-fixtures";

class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** A washbasin as Inda's records hold it: two renders, then a square sample per finish, each finish tied to its sample. */
const WASHBASIN: ProductView = product({
  slug: "washbasin-test",
  name: "WASHBASIN TEST",
  category: "furniture",
  imageMode: "isolated",
  gallery: [photo("render-1", { width: 1600, height: 1428 }), photo("render-2", { width: 1600, height: 900 }), photo("sample-white", { width: 512, height: 512 }), photo("sample-matt", { width: 512, height: 512 })],
  finishes: [option("white", { name: "White ceramic", swatch: null, image: 2 }), option("matt", { name: "White matt ceramic", swatch: null, image: 3 })],
});

const render = (view: ProductView) => renderClient(<ProductSheet product={view} />);
const stageAlt = (container: HTMLElement): string | null | undefined => container.querySelector(".ad-gallery__stage > img")?.getAttribute("alt");

describe("the rules", () => {
  it("open a furniture piece's stage on its own first photograph, and any other family's on its first finish's", () => {
    expect(stageOpening(WASHBASIN)).toBe("product");
    expect(stageOpening({ ...WASHBASIN, category: "taps" })).toBe("finish");
    expect(stageOpening({ ...WASHBASIN, category: undefined })).toBe("finish");
    const finishes = [
      { id: "white", name: "White ceramic", image: 2 },
      { id: "matt", name: "White matt ceramic", image: 3 },
    ];
    expect(initialLink(finishes, "product")).toEqual({ finish: null, image: 0, notice: null });
    expect(initialLink(finishes)).toEqual({ finish: "white", image: 2, notice: null });
  });

  it("give a furniture finish without a swatch its own sample as its chip, and leave every other finish as its record has it", () => {
    expect(sampledFinishes(WASHBASIN).map((finish) => finish.swatch)).toEqual(["/media/test/sample-white.webp", "/media/test/sample-matt.webp"]);
    const own = { ...WASHBASIN, finishes: [option("own", { image: 2 }), option("none", { swatch: null })] };
    expect(sampledFinishes(own).map((finish) => finish.swatch)).toEqual(["/media/test/own.webp", null]);
    expect(sampledFinishes({ ...WASHBASIN, category: "taps" }).map((finish) => finish.swatch)).toEqual([null, null]);
  });
});

describe("the stage's trim test", () => {
  it("reads a furniture piece's photographs, renders and room photographs alike, and no other family's", () => {
    const photographed: ProductView = { ...WASHBASIN, imageMode: "context" };
    expect(probesStage(WASHBASIN)).toBe(true);
    expect(probesStage(photographed)).toBe(true);
    expect(probesStage({ category: "sanitary" })).toBe(false);
    const { container } = render(WASHBASIN);
    expect(container.querySelector(".fb-product-stage .fb-fit-trim .ad-gallery__stage img")).not.toBeNull();
    expect(container.querySelector(".fb-product-gallery")).toHaveClass("site-gallery--contain");
    cleanup();
    const rooms = render(photographed).container;
    expect(rooms.querySelector(".fb-fit-trim .fb-product-gallery")).not.toHaveClass("site-gallery--contain");
    cleanup();
    expect(render({ ...WASHBASIN, category: "taps" }).container.querySelector(".fb-fit-trim")).toBeNull();
  });
});

describe("a washbasin's page", () => {
  it("opens on the washbasin, no finish chosen yet, the first one the group's tab stop", () => {
    const { container } = render(WASHBASIN);
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής render-1");
    const options = container.querySelector("[data-block=options]") as HTMLElement;
    expect(within(options).getAllByRole("radio").map((radio) => radio.getAttribute("aria-checked"))).toEqual(["false", "false"]);
    expect(screen.getByRole("radio", { name: /White ceramic/ })).toHaveAttribute("tabindex", "0");
    expect(container.querySelector("[data-block=options] [role=status]")).toHaveTextContent("");
  });

  it("shows each finish's sample in its chip", () => {
    const { container } = render(WASHBASIN);
    const chips = [...container.querySelectorAll("[data-block=options] .ad-swatch__chip img")].map((img) => img.getAttribute("src") ?? "");
    expect(chips).toHaveLength(2);
    expect(chips[0]).toContain("sample-white");
    expect(chips[1]).toContain("sample-matt");
  });

  it("shows a finish's sample on the stage when the finish is chosen, and the washbasin again from its thumbnail", async () => {
    const { container } = render(WASHBASIN);
    await userEvent.click(screen.getByRole("radio", { name: /White matt ceramic/ }));
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής sample-matt");
    await userEvent.click(container.querySelectorAll(".ad-gallery__thumb")[0] as HTMLElement);
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής render-1");
  });

  it("leaves a taps product as it was: the stage on the first finish's photograph, the finishes by name", () => {
    const { container } = render({ ...WASHBASIN, category: "taps" });
    expect(stageAlt(container)).toBe("Φωτογραφία δοκιμής sample-white");
    expect(container.querySelectorAll("[data-block=options] .ad-swatch__chip img")).toHaveLength(0);
  });
});
