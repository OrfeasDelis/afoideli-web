// @vitest-environment jsdom
// components/templates/collection/CodesSection.tsx: model codes as a maker prints them (Antonio Lupi Collage), for a
// collection the maker prints without products: the builds, then each code a card with its photograph or a line of its
// name, never an empty frame, each printed caption once; photographs that arrive later turn lines into cards with no
// change to the section. Test values only.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodesSection } from "@/components/templates/collection/CodesSection";
import type { CodeListView } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { photo } from "./collection-fixtures";
import { CODES } from "./record-tables-fixtures";

const render = (list: CodeListView, locale: Lang = "el") => renderClient(<CodesSection list={list} />, { locale });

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

describe("the code list", () => {
  it("states the builds, then each code as printed: a card with its photograph, or a line, never an empty frame", () => {
    const { container } = render(CODES);
    const section = container.querySelector("#codes") as HTMLElement;
    expect(section.querySelector("h2")).toHaveTextContent("Κωδικοί");
    expect(section).toHaveTextContent("3 κωδικοί");
    expect([...section.querySelectorAll(".fb-code-build h3")].map((name) => name.textContent)).toEqual(["3 στρώσεις", "2 στρώσεις"]);
    expect([...section.querySelectorAll(".fb-code-build li")].map((fact) => fact.textContent)).toEqual(["Πάχος πλαισίου 5,4 cm", "Γυαλί δοκιμής 3 mm", "Πάχος πλαισίου 4,2 cm"]);
    expect([...section.querySelectorAll(".fb-code-card h3")].map((code) => code.textContent)).toEqual(["code101"]);
    expect(section.querySelector(".fb-code-card img")).not.toBeNull();
    expect(section.querySelector(".fb-code-card")).toHaveTextContent("code101 + code102");
    // A code without a photograph is its name in the list of names under their own heading, with no caption: a caption
    // names what a photograph shows, and the page shows none of that code.
    expect(section.querySelector(".fb-code-names-title")).toHaveTextContent("Οι κωδικοί, όπως τυπώνονται");
    expect([...section.querySelectorAll(".fb-code-names li")].map((code) => code.textContent)).toEqual(["code102", "code103"]);
    expect(section.querySelector(".fb-code-names")).not.toHaveTextContent("code103 + code101");
    expect(section.querySelector(".ad-media--empty")).toBeNull();
    expect(section.querySelector(".ad-notice")).toHaveTextContent("Σημείωση κωδικών δοκιμής.");
    expect(section).toHaveTextContent("Πηγή: Φωτογραφίες δοκιμής");
  });

  it("names each printed caption once under a code, though two of its photographs print the same", () => {
    const twice: CodeListView = { ...CODES, codes: [{ code: "code104", images: [photo("code104")], pending: 1, captions: ["code104", "code104"] }] };
    const { container } = render(twice);
    expect(container.querySelectorAll("#codes .fb-code-card .fb-line__type")).toHaveLength(1);
  });

  it("carries a code's photographs once they arrive, with no change to the section", () => {
    const arrived: CodeListView = { ...CODES, codes: CODES.codes.map((code) => ({ ...code, images: [photo(code.code)], pending: 0 })) };
    const { container } = render(arrived);
    expect(container.querySelectorAll("#codes .fb-code-card")).toHaveLength(3);
    expect(container.querySelector("#codes .fb-code-names")).toBeNull();
    expect(container.querySelector("#codes .fb-code-names-title")).toBeNull();
  });
});

describe("in English", () => {
  it("names the section in English", () => {
    const { container } = render(CODES, "en");
    expect(container.querySelector("#codes h2")).toHaveTextContent("Codes");
    expect(container.querySelector("#codes")).toHaveTextContent("3 codes");
    expect(container.querySelector("#codes .fb-code-names-title")).toHaveTextContent("The codes, as printed");
  });
});
