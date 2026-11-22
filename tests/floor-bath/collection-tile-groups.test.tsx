// @vitest-environment jsdom
// A tile collection that also sells a 3D element (round 17, wave 5: Faces & Figures, a shaped tile, five relief elements,
// a composition of them and a brick) shows its products in the kinds its maker names on each type line, as the radiators
// show theirs by piece: a jump to each kind, each kind's band with its count, small kinds side by side, the 3D element
// last; a card leaves out a type line its kind's title already says. A tile collection of tile pieces alone keeps its one
// grid of cards. Every value is a test value, not a fact of any product.
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/floor-bath/collection";
import type { CollectionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, collection } from "./collection-fixtures";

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

const isolated = { imageMode: "isolated" as const };
const SET = [
  card("body", { name: "Body", type: "Χειροποίητο τρισδιάστατο στοιχείο της Δοκιμής", ...isolated }),
  card("ears", { name: "Ears", type: "Διακοσμητικά στοιχεία", ...isolated }),
  card("eyes", { name: "Eyes", type: "Διακοσμητικά στοιχεία", ...isolated }),
  card("face", { name: "Face", type: "Face", ...isolated }),
  card("figure", { name: "Figure", type: "Figure", ...isolated }),
  card("mouths", { name: "Mouths", type: "Διακοσμητικά στοιχεία", ...isolated }),
];

const KINDS: CollectionView = collection({ name: "Σύνολο δοκιμής", category: "tiles", products: { items: SET, total: SET.length } });
const PIECES: CollectionView = collection({
  name: "Πλακάκι δοκιμής",
  category: "tiles",
  products: { items: [card("a", { type: "Διακοσμητικό" }), card("b", { type: "Σοβατεπί" }), card("c", { type: "Διακοσμητικό" })], total: 3 },
});

const render = (view: CollectionView, locale: "el" | "en" = "el") => renderClient(<CollectionPage collection={view} />, { locale });
const products = (container: HTMLElement): HTMLElement => container.querySelector("#products") as HTMLElement;

describe("a tile collection that also sells a 3D element", () => {
  it("stands in the kinds its maker names, the 3D element last, with a jump to each", () => {
    const section = products(render(KINDS).container);
    const bands = within(section).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
    expect(bands).toEqual(["Διακοσμητικά στοιχεία", "Face", "Figure", "Τρισδιάστατα στοιχεία"]);
    expect(within(section).getByRole("navigation", { name: "Προϊόντα ανά είδος" })).toBeInTheDocument();
    const names = within(section).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent);
    expect(names).toEqual(["Ears", "Eyes", "Mouths", "Face", "Figure", "Body"]);
  });

  it("lets a single piece's kind stand beside the next, and leaves out a type line its kind's title says", () => {
    const section = products(render(KINDS).container);
    const groups = [...section.querySelectorAll(".fb-fit-group")];
    expect(groups.map((group) => group.classList.contains("fb-fit-group--span-1"))).toEqual([false, true, true, true]);
    const elements = groups[0] as HTMLElement;
    expect([...elements.querySelectorAll(".ad-card__type")].map((line) => line.textContent)).toEqual(["", "", ""]);
  });

  it("does the same in English", () => {
    const english = collection({ ...KINDS, products: { items: SET.map((item) => (item.id === "body" ? { ...item, type: "Handcrafted 3D element by Test" } : item)), total: SET.length } });
    const section = products(render(english, "en").container);
    expect(within(section).getByRole("navigation", { name: "Products by type" })).toBeInTheDocument();
    expect(within(section).getAllByRole("heading", { level: 3 }).at(-1)).toHaveTextContent("3D elements");
    expect(section.querySelector("#body")).toHaveTextContent("Handcrafted 3D element by Test");
  });
});

describe("a tile collection of tile pieces alone", () => {
  it("keeps its one grid of cards, in the record's order, each with its type line", () => {
    const section = products(render(PIECES).container);
    expect(section.querySelector(".fb-fit-group")).toBeNull();
    expect(within(section).queryByRole("navigation")).toBeNull();
    expect([...section.querySelectorAll(".ad-card__type")].map((line) => line.textContent)).toEqual(["Διακοσμητικό", "Σοβατεπί", "Διακοσμητικό"]);
  });
});
