// @vitest-environment jsdom
// Where components/ui/FormatMatrix goes beyond the original design package's template: the legend names the dash,
// «— δεν διατίθεται», only when a cell of the table is one (a size a surface does not offer), and draws no legend at
// all when it has nothing to say; the size column's heading names centimetres only when no row prints millimetres or
// metres. Every value is a test value, not a fact of any product.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FormatMatrix, type FormatMatrixProps } from "@/components/ui/FormatMatrix";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const NB = " ";

/** Two surfaces, every size on both: no cell is «—». */
const FULL: FormatMatrixProps = {
  surfaces: [
    { id: "a", name: "Surface A" },
    { id: "b", name: "Surface B" },
  ],
  formats: {
    a: [{ format: "60×120", thickness: `9${NB}mm` }],
    b: [{ format: "60×120", thickness: `20${NB}mm` }],
  },
  legend: [],
};

/** One size missing from the second surface: one cell is «—». */
const GAPPED: FormatMatrixProps = {
  ...FULL,
  formats: { ...FULL.formats, a: [{ format: "60×120", thickness: `9${NB}mm` }, { format: "120×120", thickness: `9${NB}mm` }] },
};

const legendItems = (container: HTMLElement): readonly string[] => [...(container.querySelector(".ad-legend")?.children ?? [])].map((item) => item.textContent ?? "");

describe("the sizes legend", () => {
  it("names the dash when a surface does not offer a size", () => {
    const { container } = renderClient(<FormatMatrix {...GAPPED} />);
    expect(container.querySelectorAll("td.is-none")).toHaveLength(1);
    expect(legendItems(container)).toEqual(["— δεν διατίθεται"]);
  });

  it("draws no legend when every surface offers every size and the record has no legend", () => {
    const { container } = renderClient(<FormatMatrix {...FULL} />);
    expect(container.querySelectorAll("td.is-none")).toHaveLength(0);
    expect(container.querySelector(".ad-legend")).toBeNull();
  });

  it("keeps the record's own items without the dash when no cell is one", () => {
    const { container } = renderClient(<FormatMatrix {...FULL} legend={[{ badge: "*", meaning: "Σημείωση δοκιμής" }, { meaning: "Δεύτερη σημείωση" }]} />, { locale: "el" });
    expect(legendItems(container)).toEqual(["* Σημείωση δοκιμής", "Δεύτερη σημείωση"]);
  });

  it("does the same in English", () => {
    expect(legendItems(renderClient(<FormatMatrix {...GAPPED} />, { locale: "en" }).container)).toEqual(["— not offered"]);
  });
});

describe("the size column's heading", () => {
  const heading = (container: HTMLElement): string => container.querySelector("thead th")?.textContent ?? "";

  it("names centimetres for sizes printed without a unit or in centimetres", () => {
    expect(heading(renderClient(<FormatMatrix {...FULL} />).container)).toBe("Μέγεθος (cm)");
  });

  it("names no unit when a row prints its size in millimetres", () => {
    const printed: FormatMatrixProps = {
      surfaces: [{ id: "_", name: "Δοκιμή" }],
      formats: { _: [{ format: "ΔΟΚΙΜΗ 190: width 190 mm. – length 1.900 mm", thickness: "mm. 15" }] },
      legend: [],
    };
    expect(heading(renderClient(<FormatMatrix {...printed} />).container)).toBe("Μέγεθος");
    expect(heading(renderClient(<FormatMatrix {...printed} />, { locale: "en" }).container)).toBe("Size");
  });
});
