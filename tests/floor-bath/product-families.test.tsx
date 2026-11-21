// @vitest-environment jsdom
// What the product sheet gains for the five families locked in round 17, each a part that shows only when the record has
// data for it and keeps the sheet's one order: related products without a photograph as lines (a radiator's accessories,
// a WC's seat); a fact printed as bullets, each on a line (sanitary ware's data sheets). The same sheet in Greek and in
// English. Every value is a test value, not a fact of any product.
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductSheet } from "@/components/floor-bath/product";
import { bulletItems } from "@/components/floor-bath/product/model";
import type { ProductView } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, MINIMAL, product } from "./product-fixtures";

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

const render = (view: ProductView, locale: Lang = "el") => renderClient(<ProductSheet product={view} />, { locale });
const related = (container: HTMLElement): HTMLElement => container.querySelector("#related") as HTMLElement;

/** A radiator with two accessories that have no photograph and one related product that has one. */
const WITH_ACCESSORIES = product({
  slug: "radiator-test",
  name: "Radiator Test h.140",
  related: [
    card("shelf", { name: "SHELF - test finish", type: "Ράφι", image: null }),
    card("pictured", { name: "Pictured test", type: "Είδος δοκιμής" }),
    card("thermostat", { name: "Thermostat test", type: "Θερμοστάτης", image: null }),
  ],
});

describe("related products without a photograph", () => {
  it("lists them as lines after the cards, each its name as one link, its type and its save toggle, with no empty frame", () => {
    const { container } = render(WITH_ACCESSORIES);
    const section = related(container);
    const lines = [...section.querySelectorAll(".fb-line")];

    expect([...section.querySelectorAll(".ad-card__name a")].map((link) => link.textContent)).toEqual(["Pictured test"]);
    expect(lines.map((line) => line.querySelector("h3 a")?.getAttribute("href"))).toEqual(["/products/shelf", "/products/thermostat"]);
    expect(lines.map((line) => line.querySelector(".fb-line__type")?.textContent)).toEqual(["Ράφι", "Θερμοστάτης"]);
    expect(within(lines[0] as HTMLElement).getByRole("button", { pressed: false })).toBeInTheDocument();
    expect(section.querySelectorAll(".ad-media--empty")).toHaveLength(0);
    expect(section.querySelector(".fb-product-related")?.compareDocumentPosition(section.querySelector(".fb-lines") as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("draws no card grid when no related product has a photograph, and states the count of all of them", () => {
    const view = product({ related: [card("a", { image: null }), card("b", { image: null })] });
    const section = related(render(view).container);
    expect(section.querySelector(".fb-product-related")).toBeNull();
    expect(section.querySelectorAll(".fb-line")).toHaveLength(2);
    expect(section.querySelector(".kicker")).toHaveTextContent("2 προϊόντα");
  });

  it("names a line's brand only when it is not the page's own", () => {
    const other = { slug: "other-brand", name: "Other Brand", href: "/brands/other-brand" };
    const view = product({ related: [card("a", { image: null, brand: other })] });
    expect(related(render(view).container).querySelector(".fb-line__brand")).toHaveTextContent("Other Brand");
  });

  it("shows nothing for a record that names no related product", () => {
    expect(related(render(MINIMAL).container)).toBeNull();
  });

  it("makes the same lines in English", () => {
    const greek = [...related(render(WITH_ACCESSORIES).container).querySelectorAll(".fb-line h3 a")].map((link) => link.getAttribute("href"));
    cleanup();
    const english = related(render(WITH_ACCESSORIES, "en").container);
    expect([...english.querySelectorAll(".fb-line h3 a")].map((link) => link.getAttribute("href"))).toEqual(greek);
    expect(english.querySelector(".kicker")).toHaveTextContent("3 products");
  });
});

describe("a fact printed as bullets", () => {
  it("reads two bullets or more as printed, and anything else as no list", () => {
    expect(bulletItems("•με υπερχείλιση •με πρόβλεψη για δύο οπές")).toEqual(["με υπερχείλιση", "με πρόβλεψη για δύο οπές"]);
    expect(bulletItems("•μόνο ένα")).toBeNull();
    expect(bulletItems("22 kg")).toBeNull();
    expect(bulletItems("Α • Β")).toBeNull();
  });

  it("sets each bullet on a line of its own, and leaves every other fact's value as it is", () => {
    const view = product({ keyFacts: [{ label: "Υπερχείλιση και οπές", value: "•με υπερχείλιση •με πρόβλεψη για δύο οπές" }, { label: "Βάρος", value: "22 kg" }] });
    const { container } = render(view);
    const values = [...container.querySelectorAll(".fb-product-facts dd")];
    const bullets = values.find((value) => value.querySelector(".fb-product-bullets") !== null);
    expect([...(bullets?.querySelectorAll("li") ?? [])].map((item) => item.textContent)).toEqual(["με υπερχείλιση", "με πρόβλεψη για δύο οπές"]);
    expect(values.find((value) => value.textContent === "22 kg")?.children).toHaveLength(0);
  });
});
