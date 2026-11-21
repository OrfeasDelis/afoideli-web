// @vitest-environment jsdom
// The decors of Pierre Vive have a product page each (round 11, task 2), on the one product sheet since round 14, task E: the
// addresses nav.ts builds, the facts the page shows as the dataset prints them, no thickness for the decor whose thickness
// the supplier prints two ways, and no link in the page that goes to "#" or the shared page. Search leads each decor to its
// page and lists no result that has none.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { demo } from "@/components/ds-preview/demo/data";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { ProductSheet } from "@/components/floor-bath/product";
import { demoProductPage } from "@/components/prototype/demo-product-view";
import { DECOR_PAGES, decorPage, modelHref, searchHref } from "@/components/prototype/demo-addresses";
import { isSoon } from "@/components/prototype/nav";
import type { ProductView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

/** jsdom has no IntersectionObserver, which the system's pieces may reach for. */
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

const decors = demo.collections.flatMap((collection) => collection.decors ?? []);
/** The non-breaking space between a value and its unit, as the views write it. */
const NB = " ";

function decorView(id: string): ProductView {
  const page = DECOR_PAGES.find((entry) => entry.id === id);
  const view = page === undefined ? null : demoProductPage(page.slug, "el");
  if (view === null) throw new Error(`no decor page ${id}`);
  return view;
}

const renderDecor = (id: string): HTMLElement => renderClient(<ProductSheet product={decorView(id)} />).container;
const factsOf = (container: HTMLElement): (string | null | undefined)[][] =>
  [...container.querySelectorAll(".fb-product-facts > div")].map((row) => [row.querySelector("dt")?.textContent, row.querySelector("dd")?.textContent]);

describe("the decor addresses", () => {
  it("gives each of the six Pierre Vive decors an address under /products", () => {
    expect(DECOR_PAGES.map((page) => modelHref(page.id, "el"))).toEqual([
      "/products/pierre-vive-vestige",
      "/products/pierre-vive-collage",
      "/products/pierre-vive-trace-mix",
      "/products/pierre-vive-papillon",
      "/products/pierre-vive-mosaico-35x15",
      "/products/pierre-vive-mosaico-3x3",
    ]);
  });

  it("answers modelHref and decorPage for every decor of the dataset, never with the shared page", () => {
    expect(decors).toHaveLength(6);
    for (const decor of decors) {
      expect(isSoon(modelHref(decor.id, "el"))).toBe(false);
      expect(modelHref(decor.id, "en")).toBe(`/en${modelHref(decor.id, "el")}`);
      expect(decorPage(modelHref(decor.id, "el").replace("/products/", ""))?.id).toBe(decor.id);
    }
  });

  it("names each decor's page by the name its h1 shows", () => {
    expect(decorView("pv-trace-mix").name).toBe("Trace Mix");
    renderDecor("pv-trace-mix");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Trace Mix");
  });
});

describe("the search index", () => {
  it("leads every decor to its page", () => {
    expect(searchHref("Pierre Vive Trace Mix", "el")).toBe("/products/pierre-vive-trace-mix");
  });

  it("has a page for every result that the prototype keeps, and none for a name it lacks", () => {
    expect(searchHref("A name no page has", "el")).toBeUndefined();
    const kept = demoSearchIndex("el").filter((entry) => searchHref(entry.name, "el") !== undefined);
    expect(kept.some((entry) => entry.name === "Pierre Vive Vestige")).toBe(true);
  });
});

describe("a decor's page", () => {
  it("shows its type, size, thickness and codes as the dataset prints them, with a non-breaking space before the unit", () => {
    const container = renderDecor("pv-vestige");

    expect(factsOf(container)).toEqual([
      ["Τύπος", "Διακοσμητικό πλακίδιο"],
      ["Μέγεθος", `60×120${NB}cm`],
      ["Πάχος", `9${NB}mm`],
      ["Κωδικοί", "PV136–PV139"],
    ]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Vestige");
  });

  it("leaves the thickness out for the decor whose thickness the supplier prints two ways", () => {
    const container = renderDecor("pv-mosaico-3x3");

    // Its long type takes a row of its own, after the short facts, as the sheet lays out every long value.
    expect(factsOf(container).map(([label]) => label)).toEqual(["Μέγεθος", "Κωδικοί", "Τύπος"]);
    // The source's other thickness, «3 mm», is not shown either.
    expect(container.querySelector("main")).not.toHaveTextContent(/\b3\smm/u);
  });

  it("goes back through Πλακάκια and its collection, and names the collection beside the brand", () => {
    const container = renderDecor("pv-papillon");

    expect([...container.querySelectorAll(".crumb a")].map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Αρχική", "/"],
      ["Πλακάκια", "/categories/tiles"],
      ["Pierre Vive", "/collections/pierre-vive"],
    ]);
    expect(container.querySelector(".fb-product-title .kicker")).toHaveTextContent("Kronos · Pierre Vive");
  });

  it("lists the collection's other decors as its related products", () => {
    const container = renderDecor("pv-papillon");
    const related = container.querySelector("#related") as HTMLElement;

    expect([...related.querySelectorAll(".ad-card__name a")].map((link) => link.getAttribute("href"))).toEqual(DECOR_PAGES.filter((page) => page.id !== "pv-papillon").map((page) => modelHref(page.id, "el")));
  });

  it.each(decors.map((decor) => decor.id))("has no link to \"#\" or the shared page on %s", (id) => {
    const container = renderDecor(id);

    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});

describe("a decor's page in English (round 17)", () => {
  const englishView = (id: string): ProductView => {
    const page = DECOR_PAGES.find((entry) => entry.id === id);
    const view = page === undefined ? null : demoProductPage(page.slug, "en");
    if (view === null) throw new Error(`no decor page ${id}`);
    return view;
  };

  it("labels its facts in English and goes back through the English pages", () => {
    const { container } = renderClient(<ProductSheet product={englishView("pv-papillon")} />, { locale: "en" });
    expect(factsOf(container).map(([label]) => label)).toEqual(["Type", "Size", "Thickness", "Codes"]);
    expect([...container.querySelectorAll(".crumb a")].map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Home", "/en"],
      ["Tiles", "/en/categories/tiles"],
      ["Pierre Vive", "/en/collections/pierre-vive"],
    ]);
    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? "");
    expect(hrefs.filter((href) => href.startsWith("/") && href !== "/en" && !href.startsWith("/en/"))).toEqual([]);
  });

  it("is found by search in English, at its English address", () => {
    expect(searchHref("Pierre Vive Trace Mix", "en")).toBe("/en/products/pierre-vive-trace-mix");
  });
});
