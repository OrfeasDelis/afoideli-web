// @vitest-environment jsdom
// The two taps records through the fittings layout (round 15): Fantini Nostromo and Zucchetti Octo X, their products
// grouped by the use each product's own type line names, with the counts the records give; the designer stated once,
// under the name; the finishes once, in the head; each cell's finishes from its own product record. Each view is rendered
// here directly, as the route serves it (Octo X's address is served since the round 15 review: octo-x-collection.test.tsx).
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { CollectionPage } from "@/components/floor-bath/collection";
import { getCollection, type CollectionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

/** The section nav watches the sections with an IntersectionObserver, which jsdom lacks. */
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

async function page(slug: string): Promise<HTMLElement> {
  const view: CollectionView | null = await getCollection("el", slug);
  if (view === null) throw new Error(`no record ${slug}`);
  return renderClient(<CollectionPage collection={view} />).container;
}

const bands = (container: HTMLElement): (string | undefined)[][] =>
  [...container.querySelectorAll(".fb-fit-group__band")].map((band) => [band.querySelector("h3")?.textContent, band.querySelector(".fb-fit-group__count")?.textContent]);
const codes = (container: HTMLElement, group: string): string[] => [...container.querySelectorAll(`#products-${group} .ad-card__name a`)].map((link) => link.textContent ?? "").sort();
const dotsOf = (container: HTMLElement, code: string): string[] => {
  const cell = within(container.querySelector("#products") as HTMLElement).getByRole("link", { name: code }).closest("li") as HTMLElement;
  return within(within(cell).getByRole("list", { name: "Φινιρίσματα" })).getAllByRole("listitem").map((item) => item.textContent ?? "");
};

describe("Fantini Nostromo", () => {
  // It renders a collection of 42 products: room for a machine busy with the whole suite.
  it("groups its 42 products by use: the basin, the shower, and the two deck-mounted mixers whose type names no use", { timeout: 20_000 }, async () => {
    const container = await page("fantini-nostromo");

    expect(bands(container)).toEqual([
      ["Νιπτήρας", "39 προϊόντα"],
      ["Ντους", "1 προϊόν"],
      ["Άλλα είδη", "2 προϊόντα"],
    ]);
    expect(codes(container, "shower")).toEqual(["5002E863B+4400M063A"]);
    expect(codes(container, "other")).toEqual(["5002E895", "5002G995"]);
    expect(container.querySelectorAll("#products .fb-fit-cell")).toHaveLength(42);
  });

  it("states its designer once, under the name, its eleven finishes once and uncounted, and asks for its catalogue in its files", async () => {
    const container = await page("fantini-nostromo");
    const head = container.querySelector(".fb-fit-head") as HTMLElement;

    expect(head.querySelector(".fb-fit-head__designer")).toHaveTextContent("Matteo Thun & Antonio Rodriguez");
    expect(screen.getAllByText(/Matteo Thun & Antonio Rodriguez/u)).toHaveLength(1);
    expect(head.querySelectorAll(".fb-fit-finishes li")).toHaveLength(11);
    expect([...head.querySelectorAll(".fb-collection-facts dt")].map((term) => term.textContent)).toEqual(["Προϊόντα", "Υλικό"]);
    // The catalogue is sent on request: the files list asks for it, the head does not say it again.
    expect(within(head).queryByRole("link", { name: /κατάλογο/u })).toBeNull();
    expect(container.querySelector("#documents .ad-downloads")).toHaveTextContent("Κατάλογος");
    expect(container.querySelector(".fb-fit-opener img")?.getAttribute("alt")).toMatch(/^Μπάνιο με τοίχους/u);
    expect(head.querySelector(".fb-fit-head__figure img")?.getAttribute("alt")).toMatch(/^Μπαταρία νιπτήρα Nostromo/u);
  });

  it("shows each product's own finishes on its cell: four, then the rest counted", async () => {
    const container = await page("fantini-nostromo");

    expect(dotsOf(container, "24028436")).toEqual(["Chrome", "Matt Black", "Matt White", "Matt Gun Metal PVD", "+7και 7 ακόμη"]);
    expect(dotsOf(container, "5002G604WF")).toEqual(["Chrome", "Brushed Stainless Steel"]);
  });
});

describe("Zucchetti Octo X", () => {
  it("groups its 31 products by use, a bath-shower mixer under both (S-04), the diverters and the wall valve, whose types name no use, with the rest", async () => {
    const container = await page("zucchetti-octo-x");

    expect(bands(container)).toEqual([
      ["Νιπτήρας", "12 προϊόντα"],
      ["Μπιντέ", "3 προϊόντα"],
      ["Ντους", "11 προϊόντα"],
      ["Μπανιέρα", "6 προϊόντα"],
      ["Άλλα είδη", "3 προϊόντα"],
    ]);
    expect(codes(container, "bath")).toEqual(["ZOX508", "ZOX5511", "ZOX5695", "ZOX775", "ZOX776", "ZOX778"]);
    expect(codes(container, "bidet")).toEqual(["ZOX379", "ZOX417", "ZOX5737"]);
    expect(codes(container, "other")).toEqual(["Z94636", "Z94637", "ZOX5729"]);
  });

  it("has one h1, its six finishes in the head, no catalogue action, and no link to \"#\" or to the «not built» page", async () => {
    const container = await page("zucchetti-octo-x");
    const head = container.querySelector(".fb-fit-head") as HTMLElement;

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(head.querySelector(".fb-fit-head__designer")).toHaveTextContent("David Lopez Quincoces");
    expect(head.querySelectorAll(".fb-fit-finishes li")).toHaveLength(6);
    expect([...head.querySelectorAll(".fb-collection-facts dt")].map((term) => term.textContent)).toEqual(["Προϊόντα", "Υλικό"]);
    expect(within(head).queryByRole("link", { name: /κατάλογο/u })).toBeNull();
    expect(container.querySelector(".fb-fit-opener figcaption")).toHaveTextContent("ZOX5515 σε PVD Brushed British Gold");
    expect([...container.querySelectorAll("a")].map((link) => link.getAttribute("href")).filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});
