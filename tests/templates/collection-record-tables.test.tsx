// @vitest-environment jsdom
// Where a sheet's configurations and a list of codes stand on a collection page (components/templates/collection):
// after the products and before the files, in the page index, in every layout that finds the field; absent for a
// record that carries neither. Test values only.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/templates/collection";
import type { CollectionView } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, TILE } from "./collection-fixtures";
import { CODES, CONFIGURATIONS, PAGE } from "./record-tables-fixtures";

const render = (view: CollectionView, locale: Lang = "el") => renderClient(<CollectionPage collection={view} />, { locale });
const sectionIds = (container: HTMLElement): readonly string[] => [...container.querySelectorAll("main section[id]")].map((section) => section.id);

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

describe("where the sections stand", () => {
  it("come after the products and before the files, each in the page index", () => {
    const { container } = render({ ...PAGE, products: { items: [card("p1")], total: 1 } });
    expect(sectionIds(container).filter((id) => ["products", "configurations", "codes", "documents"].includes(id))).toEqual(["products", "configurations", "codes", "documents"]);
    const index = [...container.querySelectorAll(".section-nav a")].map((link) => link.getAttribute("href"));
    expect(index).toEqual(expect.arrayContaining(["#configurations", "#codes"]));
  });

  it("show in the tile layout too, after the products", () => {
    const { container } = render({ ...TILE, products: { items: [card("p1")], total: 1 }, configurations: CONFIGURATIONS, codes: CODES });
    expect(container.querySelector("main.fb-collection--tile")).not.toBeNull();
    expect(sectionIds(container).filter((id) => ["products", "configurations", "codes"].includes(id))).toEqual(["products", "configurations", "codes"]);
  });

  it("are absent for a record that carries neither field", () => {
    const { container } = render({ ...PAGE, configurations: undefined, codes: undefined });
    expect(container.querySelector("#configurations")).toBeNull();
    expect(container.querySelector("#codes")).toBeNull();
    cleanup();
    const tile = render(TILE);
    expect(tile.container.querySelector("#configurations, #codes")).toBeNull();
  });

  it("stand in the English page's index in English", () => {
    const { container } = render(PAGE, "en");
    expect([...container.querySelectorAll(".section-nav a")].map((link) => link.textContent)).toEqual(expect.arrayContaining(["Configurations", "Codes"]));
  });
});
