// Parquet takes the tile layout through FAMILIES (components/templates/collection/model.ts), as Original Parquet
// Impregnati shows. Its colour pictures are a plank's slats, shown whole in the widest frame, contained, their colours
// kept; its named formats stand in the band's sizes tab, printed in millimetres under a heading that names no
// centimetres, their printed thickness as printed. Every value is a test value, not a fact of any product.
// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/templates/collection";
import { familyOf } from "@/components/templates/collection/model";
import type { CollectionView, OptionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { collection } from "./collection-fixtures";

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

const colour = (id: string, extra: Partial<OptionView> = {}): OptionView => ({ id, name: id.toUpperCase(), swatch: `/media/test/${id}.webp`, status: "documented", ...extra });
const render = (view: CollectionView, locale: "el" | "en" = "el") => renderClient(<CollectionPage collection={view} />, { locale });

describe("the registry, by the record's category", () => {
  it("gives parquet the tile layout with its colours as slats", () => {
    expect(familyOf("parquet")).toMatchObject({ layout: "tile", options: "colours", prefers: "samples", opens: true, slab: "slat" });
  });
});

describe("parquet", () => {
  const view = collection({
    name: "Δρυς δοκιμής",
    category: "parquet",
    colours: ["oak", "walnut"].map((id) => colour(id, { group: "Χρώματα" })),
    formats: { _: [{ format: "ΔΟΚΙΜΗ 190: width 190 mm. – length 1.900 mm**", thickness: "mm. 15 (nobile 4 mm.)*", codes: {} }] },
    formatLegend: [{ badge: "*", meaning: "Ονομαστικό πάχος" }],
    enquiry: { types: ["samples", "info"], href: "#enquiry" },
  });

  it("shows each colour's slat whole, contained in the widest frame", () => {
    const { container } = render(view);
    const slats = container.querySelector(".fb-tile-slats") as HTMLElement;
    expect(slats).not.toBeNull();
    const frames = [...slats.querySelectorAll(".ad-media")];
    expect(frames).toHaveLength(2);
    for (const frame of frames) expect(frame).toHaveClass("ad-media--wide", "ad-media--contain");
    expect(slats).toHaveTextContent("OAK");
  });

  it("lists the named formats with their printed thickness as printed, under a heading that names no centimetres", () => {
    const { container } = render(view);
    const table = container.querySelector(".ad-table--matrix") as HTMLElement;
    expect(table.querySelector("thead th")).toHaveTextContent(/^Μέγεθος$/u);
    expect(within(table).getByText("mm. 15 (nobile 4 mm.)*")).not.toHaveClass("ad-badge");
    expect([...(container.querySelector(".ad-legend")?.children ?? [])].map((item) => item.textContent)).toEqual(["* Ονομαστικό πάχος"]);
  });
});
