// @vitest-environment jsdom
// Round 17, wave 8 (BR-17): the logos are fetched at the size they are shown. Home's line of brands drew each raster logo
// from its raw file (4Design's PNG is 2,560px wide and 72 kB for a slot of at most 140px), where the Brands page sends the
// same files through the image optimizer (A-28): a raster logo now comes through the optimizer at the slot's width and twice
// it, an SVG as it is (the optimizer serves none). The header's wordmark is shown 154px wide (113px on a phone) and was
// fetched at 1,920px, the optimizer's widest: it now names the slot it fills, so the browser takes a file of that size.
// No colour or font literal appears in this file: npm run verify scans it.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Wordmark, WORDMARK_SIZES } from "@/components/floor-bath/Wordmark/Wordmark";
import { BrandLine, type LineBrand } from "@/components/floor-bath/home/BrandLine";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const BRANDS: readonly LineBrand[] = [
  { id: "raster", name: "Raster", href: "/brands/raster", logo: "/brands/raster.png" },
  { id: "webp", name: "Webp", logo: "/brands/webp.webp" },
  { id: "vector", name: "Vector", logo: "/brands/vector.svg" },
];

/** The optimizer's widths an address of the srcset asks for. */
const widthsOf = (srcset: string): readonly number[] => [...srcset.matchAll(/[?&]w=(\d+)/g)].map((match) => Number(match[1]));

describe("Home's line of brands", () => {
  it("fetches a raster logo through the optimizer at the slot's width and twice it, never its raw file", () => {
    renderClient(<BrandLine brands={BRANDS} />);
    const line = screen.getByRole("list", { name: "Brands" });
    for (const [name, file] of [
      ["Raster", "/brands/raster.png"],
      ["Webp", "/brands/webp.webp"],
    ] as const) {
      const logo = within(line).getByRole("img", { name });
      const src = logo.getAttribute("src") ?? "";
      expect(src.startsWith("/_next/image?url=")).toBe(true);
      expect(decodeURIComponent(src)).toContain(`url=${file}`);
      const widths = widthsOf(logo.getAttribute("srcset") ?? "");
      expect(widths).toHaveLength(2);
      // The slot is at most 140px wide (home.css, .fb-home-brand__logo): its file at most 384px, never the raw one.
      expect(Math.max(...widths)).toBeLessThanOrEqual(384);
      expect(Math.min(...widths)).toBeGreaterThanOrEqual(140);
    }
  });

  it("draws an SVG logo as it is, since the optimizer serves none", () => {
    renderClient(<BrandLine brands={BRANDS} />);
    const line = screen.getByRole("list", { name: "Brands" });
    const logo = within(line).getByRole("img", { name: "Vector" });
    expect(logo).toHaveAttribute("src", "/brands/vector.svg");
    expect(logo).not.toHaveAttribute("srcset");
  });

  it("writes the loop's copy with the same files, its pictures without a name", () => {
    const { container } = renderClient(<BrandLine brands={BRANDS} />);
    const [line, copy] = [...container.querySelectorAll(".fb-home-brands__line")];
    const sources = (list: Element | undefined) => [...(list?.querySelectorAll("img") ?? [])].map((image) => image.getAttribute("src"));
    expect(sources(copy)).toEqual(sources(line));
    for (const image of copy?.querySelectorAll("img") ?? []) expect(image).toHaveAttribute("alt", "");
  });
});

describe("the header's wordmark", () => {
  it("names the slot it fills, 154px wide and 113px on a phone, so the browser never takes the 1,920px file", () => {
    const { container } = renderClient(<Wordmark href="/" />);
    const image = container.querySelector(".logo img");
    expect(image).toHaveAttribute("sizes", WORDMARK_SIZES);
    const slots = [...WORDMARK_SIZES.matchAll(/(\d+)px(?=,|$)/g)].map((match) => Number(match[1]));
    expect(slots).toEqual([114, 154]);
  });
});
